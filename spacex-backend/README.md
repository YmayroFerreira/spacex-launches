# spacex-backend

API em **TypeScript + Fastify** que consome a [Launch Library 2](https://thespacedevs.com/llapi) (LL2), filtra os lançamentos da **SpaceX** e entrega:

- o próximo lançamento;
- o último lançamento;
- os próximos lançamentos (paginado);
- os lançamentos passados (paginado).

O frontend (`spacex-frontend`) consome apenas esta API, nunca a LL2 diretamente.

---

## Como rodar

**Requisitos:** Node.js 22 ou superior.

```bash
cd spacex-backend
npm install
cp .env.example .env   # opcional: todas as variáveis têm valor padrão
npm run dev            # http://localhost:3333
```

| Comando                           | O que faz                                      |
| --------------------------------- | ---------------------------------------------- |
| `npm run dev`                     | desenvolvimento com recarga automática         |
| `npm run build` / `npm start`     | compila para `dist/` e roda a versão compilada |
| `npm test`                        | roda os testes                                 |
| `npm run test:coverage`           | testes com relatório de cobertura              |
| `npm run typecheck`               | checagem de tipos                              |
| `npm run lint` / `npm run format` | verifica / corrige estilo e lint (Biome)       |
| `npm run check`                   | tipos + lint + testes (o mesmo que o CI roda)  |

---

## Endpoints

| Método e rota                   | Resposta                         |
| ------------------------------- | -------------------------------- |
| `GET /launches/next`            | `{ data: Launch }`               |
| `GET /launches/latest`          | `{ data: Launch }`               |
| `GET /launches/upcoming?page=1` | `{ data: Launch[], pagination }` |
| `GET /launches/past?page=1`     | `{ data: Launch[], pagination }` |
| `GET /launches/{id}`            | `{ data: Launch }`               |
| `GET /health`                   | `{ status: "ok", uptime }`       |
| `GET /`                         | lista das rotas                  |

`page` começa em 1 (padrão 1). O tamanho da página é **fixo em 10**, definido pelo servidor; `?limit` é ignorado (motivo em "Cache" abaixo).

`GET /launches/{id}` não é pedido no desafio: serve à página de detalhes do frontend quando ela é aberta por link direto. O `id` é o UUID da LL2 (o mesmo das listas); fora desse formato → 400; inexistente ou de outra empresa → 404. Para não gastar a cota da LL2, todo lançamento que vem numa lista já fica em cache pelo id, e um id inexistente é lembrado pelo mesmo TTL do cache.

### Exemplo

`GET /launches/upcoming?page=1` (trecho: só o 1º dos 10 itens)

```json
{
  "data": [
    {
      "id": "…",
      "name": "Falcon 9 Block 5 | NROL-132",
      "date": "2026-12-04T20:17:56Z",
      "datePrecision": "Second",
      "windowStart": "2026-12-04T20:02:00Z",
      "windowEnd": "2026-12-04T23:02:00Z",
      "status": { "id": 1, "name": "Go for Launch", "abbrev": "Go", "description": "…" },
      "rocket": "Falcon 9 Block 5",
      "mission": {
        "name": "NROL-132",
        "type": "Government/Top Secret",
        "description": "…",
        "orbit": "Low Earth Orbit"
      },
      "launchPad": { "name": "Space Launch Complex 4E", "location": "Vandenberg SFB, CA, USA" },
      "imageUrl": "https://…",
      "thumbnailUrl": "https://…",
      "imageCredit": "SpaceX",
      "probability": null,
      "webcastLive": false,
      "failReason": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 136,
    "totalPages": 14,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

### Erros

Todos os erros têm o formato `{ "error": string, "message": string }`.

| Status | Quando                                                                                |
| ------ | ------------------------------------------------------------------------------------- |
| 400    | `page` inválido (inclui `issues` com o campo e o motivo)                              |
| 404    | não há lançamento para `/next` ou `/latest`                                           |
| 429    | limite de requisições por IP da nossa API excedido                                    |
| 502    | a LL2 falhou, demorou demais ou respondeu fora do formato esperado, e não havia cache |
| 503    | a LL2 recusou por limite de uso (429 dela), e não havia cache                         |

---

## Arquitetura

```
src/
├── server.ts                      ponto de entrada (abre a porta, encerramento gracioso)
├── app.ts                         monta a aplicação: liga as peças, CORS, rate limit, erros, rotas
├── config/env.ts                  variáveis de ambiente validadas com Zod
├── lib/
│   ├── errors.ts                  UpstreamError (502/503) e NotFoundError (404)
│   └── ttl-cache.ts               cache em memória com TTL
├── routes/                        GET / e GET /health
└── modules/launches/
    ├── launches.routes.ts         camada HTTP: valida parâmetros, chama o service
    ├── launches.service.ts        regras: cache, paginação, próximo/último
    ├── launches.mapper.ts         LL2 → formato da nossa API
    ├── launches.types.ts          contrato público da API
    ├── ll2.client.ts              chamadas HTTP à LL2
    └── ll2.schemas.ts             formato esperado da resposta da LL2 (Zod)
```

Fluxo de uma requisição: **routes → service → (cache) → client → LL2**. Cada camada só conhece a de baixo, e o service recebe o client por injeção de dependência, o que permite testá-lo sem rede.

### Integração com a LL2

- Base `https://ll.thespacedevs.com/2.3.0`, endpoints `/launches/upcoming/` e `/launches/previous/`.
- Filtro `lsp__id=121` (SpaceX), `mode=normal` (inclui foguete, missão e plataforma).
- Ordenação explícita: `net` nos próximos e `-net` nos passados.
- `hide_recent_previous=true` nos próximos: por padrão a LL2 inclui ali os lançamentos das últimas 24h, e um lançamento em voo apareceria como "próximo" e "último" ao mesmo tempo.
- Toda resposta é validada com Zod antes do uso.

### Cache e o limite de 15 requisições/hora da LL2

A LL2 gratuita aceita ~15 requisições por hora. Para respeitar isso:

1. **Cache em memória com TTL** (10 min por padrão) por lista + página.
2. **Uma busca só para chamadas simultâneas:** requisições que chegam juntas com o cache vazio compartilham a mesma chamada à LL2.
3. **Stale-if-error:** se a LL2 falhar e houver dado vencido, ele é devolvido em vez de um erro.
4. **Tamanho de página fixo (10), definido pelo servidor:** `/next` e `/latest` reaproveitam a página 1 das listas, e variar o tamanho não gera chamadas novas à LL2.
5. **Página além do fim** é respondida sem consultar a LL2.
6. **Rate limit por IP** (100 req/min por padrão) protege a API contra excesso de tráfego.

Medição com a LL2 real: 6 chamadas repetidas à API geraram 2 à LL2 (a primeira levou ~2s, as seguintes ~3ms).

**Por que o tamanho da página é fixo:** quando o cliente escolhia o `limit`, cada combinação de `page`/`limit` era uma chave de cache diferente, e 15 combinações bastavam para esgotar a cota da LL2 (o rate limit por IP, por minuto, não impedia isso). Fixar o tamanho no servidor resolveu com pouco código. Risco restante: percorrer de propósito muitas páginas diferentes. A evolução seria buscar a LL2 em blocos de 100 e recortar localmente; a base inteira (~890 lançamentos) caberia em 10 requisições.

O cache é em memória porque a API roda numa instância só. Com várias instâncias, ele seria trocado por Redis; a troca ficaria isolada em `TtlCache`.

---

## Variáveis de ambiente

| Variável                                  | Padrão                              | Descrição                                                   |
| ----------------------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`                                | `development`                       | `development`, `test` ou `production`                       |
| `HOST` / `PORT`                           | `0.0.0.0` / `3333`                  | endereço do servidor                                        |
| `LOG_LEVEL`                               | `info`                              | nível de log (Pino)                                         |
| `CORS_ORIGIN`                             | `http://localhost:5173`             | origens liberadas, separadas por vírgula                    |
| `TRUST_PROXY`                             | `false`                             | `true` atrás de proxy (Render/Railway) para obter o IP real |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | `100` / `60000`                     | limite de requisições por IP                                |
| `LL2_BASE_URL`                            | `https://ll.thespacedevs.com/2.3.0` | endereço da LL2                                             |
| `LL2_SPACEX_ID`                           | `121`                               | ID da SpaceX na LL2                                         |
| `LL2_TIMEOUT_MS`                          | `10000`                             | timeout das chamadas à LL2                                  |
| `CACHE_TTL_SECONDS`                       | `600`                               | validade do cache                                           |

Valores inválidos impedem a aplicação de subir, com mensagem indicando a variável.

---

## Testes

56 testes (Vitest), ~98% de cobertura de linhas, nenhum acessa a internet.

- **Fixtures reais:** `tests/fixtures/` contém respostas reais da LL2, reduzidas.
- **Injeção de dependência:** `fetch` falso para o client, client falso para o service, service montado com client falso para as rotas (`app.inject`).
- **Relógio injetável** no cache, para testar o vencimento sem esperar.

O CI (`.github/workflows/backend.yml`) roda tipos, lint, testes e build a cada push que altere o backend.

---

## Stack

|               |                                                 |
| ------------- | ----------------------------------------------- |
| Runtime       | Node.js 22+, ES Modules                         |
| Linguagem     | TypeScript (strict)                             |
| HTTP          | Fastify, `@fastify/cors`, `@fastify/rate-limit` |
| Validação     | Zod                                             |
| Chamadas HTTP | `fetch` nativo + `AbortSignal.timeout`          |
| Testes        | Vitest + cobertura V8                           |
| Lint/format   | Biome                                           |

**Por que essas escolhas:**

- **Fastify** (e não Express ou NestJS): já traz log, tratamento de erros, suporte a TypeScript e teste sem abrir porta (`app.inject`). Express precisaria de peças extras, e NestJS é pesado para 5 rotas.
- **Zod nas bordas:** o TypeScript não existe quando o código roda. O Zod confere o que vem de fora: variáveis de ambiente (o servidor nem liga se houver erro), parâmetros da URL e a resposta da LL2.
- **Erros com significado e um tratador único:** o código lança `NotFoundError` ou `UpstreamError`, e só o `app.ts` decide o status. Erros inesperados viram 500 sem expor detalhes internos.
- **CORS restrito e limite por IP:** só o endereço do site pode chamar a API, e só com `GET`. O limite por IP protege a nossa API; quem protege a cota da LL2 é o cache.
- **`fetch` nativo, sem bibliotecas de cache ou HTTP:** o Node 22 já traz o necessário. Uma dependência a menos para manter.

---

## Limitações e próximos passos

- Cache não compartilhado entre instâncias → Redis, se escalar.
- Sem URL de transmissão: em `mode=normal` a LL2 devolve `vid_urls` vazio; exigiria `mode=detailed` ou consultas por lançamento.
- Documentação interativa (OpenAPI/Swagger) não implementada.
- `GET /launches/{id}` com UUIDs válidos e sempre diferentes, fora do cache, gasta uma requisição da LL2 cada; um limite por IP mais apertado nessa rota fecharia a brecha.
