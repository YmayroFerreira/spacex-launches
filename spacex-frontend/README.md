# spacex-frontend

Aplicação **React + TypeScript (Vite)** que consome o [`spacex-backend`](../spacex-backend) e mostra:

- o próximo lançamento da SpaceX;
- o último lançamento;
- os próximos lançamentos (paginado);
- os lançamentos passados (paginado).

O frontend conversa **apenas** com o `spacex-backend`, nunca com a Launch Library 2 diretamente.

> **Estado:** base pronta (dados, paginação, estados de carregando/erro, testes). Em andamento: layout final, teste A/B com PostHog e Hotjar.

---

## Como rodar

**Requisitos:** Node.js 22+ e o `spacex-backend` rodando (por padrão em `http://localhost:3333`).

```bash
cd spacex-frontend
npm install
cp .env.example .env   # ajuste VITE_API_URL se o backend estiver em outro endereço
npm run dev            # http://localhost:5173
```

| Comando                              | O que faz                                               |
| ------------------------------------ | ------------------------------------------------------- |
| `npm run dev`                        | servidor de desenvolvimento com atualização instantânea |
| `npm run build`                      | checa tipos e gera os arquivos estáticos em `dist/`     |
| `npm run preview`                    | serve o `dist/` localmente, como em produção            |
| `npm test` / `npm run test:coverage` | testes (Vitest + Testing Library)                       |
| `npm run typecheck`                  | checagem de tipos                                       |
| `npm run lint` / `npm run format`    | lint e formatação (Biome)                               |
| `npm run check`                      | tipos + lint + testes (o mesmo que o CI roda)           |

---

## Variáveis de ambiente

| Variável            | Padrão                     | Descrição                                                      |
| ------------------- | -------------------------- | -------------------------------------------------------------- |
| `VITE_API_URL`      | `http://localhost:3333`    | endereço do `spacex-backend`                                   |
| `VITE_POSTHOG_KEY`  | vazio                      | chave pública do projeto no PostHog; vazia = PostHog desligado |
| `VITE_POSTHOG_HOST` | `https://us.i.posthog.com` | região do PostHog                                              |

Variáveis `VITE_*` são embutidas no código no momento do build e ficam **públicas** no navegador. Só valores públicos entram aqui.

---

## Arquitetura

```
src/
├── main.tsx                  ponto de entrada: inicia o analytics e monta os providers
├── App.tsx                   página única com as 4 seções
├── config/env.ts             leitura das variáveis VITE_*
├── api/
│   ├── types.ts              contrato com o backend (Launch, PaginatedLaunches...)
│   └── client.ts             chamadas HTTP ao backend + ApiError
├── hooks/useLaunches.ts      hooks de dados (React Query) e chaves de cache
├── analytics/posthog.ts      PostHog: inicialização, flags, eventos (track)
├── lib/
│   ├── queryClient.ts        configuração do React Query (cache, novas tentativas)
│   └── format.ts             datas em português, respeitando a precisão da LL2
├── components/               LaunchCard, FeaturedLaunch, LaunchListSection, QueryStatus
└── test/                     setup dos testes e dados de exemplo
```

Fluxo: **componente → hook (React Query) → `api/client.ts` → spacex-backend**. Os componentes não sabem como os dados são buscados; o cliente HTTP não sabe nada de React.

### Decisões principais

- **Vite** (SPA) em vez de Next.js: o desafio pede frontend e backend separados; uma SPA deixa a fronteira clara.
- **TanStack Query** para dados do servidor: carregando/erro, cache (60 s, alinhado ao `Cache-Control` do backend), novas tentativas só para erros 5xx/rede e paginação sem "piscar" (`keepPreviousData`).
- **Tipos próprios** (`api/types.ts`) em vez de importar do backend: os projetos não compartilham código; o contrato é a API HTTP.
- **PostHog atrás de uma fachada** (`analytics/posthog.ts`): componentes usam `track()` e constantes; sem chave configurada, nada é enviado e o site funciona normalmente.
- **CSS Modules**: estilos isolados por componente, sem dependência extra.
- **Datas respeitando a precisão:** um lançamento previsto para "março de 2027" não aparece como "1 de março às 00:00".

---

## Testes

Vitest + Testing Library + jsdom. Nenhum teste acessa a rede: o `fetch` é substituído por um falso que responde como o backend.

- `api/client.test.ts`: URLs, extração de `data`, mensagens de erro, falha de conexão.
- `lib/format.test.ts`: formatação por precisão (fuso fixo em UTC para o resultado não depender da máquina).
- `App.test.tsx`: a página inteira — as 4 seções, troca de página e erro com "Tentar novamente".

---

## Limitações conhecidas

- O pacote final tem ~640 kB (~210 kB comprimido), dos quais ~415 kB são do `posthog-js`. Otimização possível: carregar o PostHog de forma assíncrona (`import()` dinâmico), depois da primeira renderização.
