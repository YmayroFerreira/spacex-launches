# spacex-frontend

Aplicação **React + TypeScript (Vite)** que consome o [`spacex-backend`](../spacex-backend) e mostra:

- o próximo lançamento da SpaceX, em destaque, com contagem regressiva em blocos;
- o último lançamento;
- os próximos lançamentos, numa linha do tempo agrupada por mês (paginado);
- os lançamentos passados, numa grade de cards com foto (paginado);
- no topo, o total de próximos e de lançamentos no histórico (do `pagination.total`, sem chamada extra).

Também inclui um **teste A/B com PostHog** (imagem do foguete no destaque: com × sem) e o script do **Hotjar**.

O frontend conversa **apenas** com o `spacex-backend`, nunca com a Launch Library 2 diretamente. As **imagens** são a exceção: o backend entrega os endereços e o crédito, e o navegador baixa os arquivos direto do servidor de arquivos da The Space Devs (não contam no limite da LL2).

---

## Como rodar

**Requisitos:** Node.js 22+ e o `spacex-backend` rodando (por padrão em `http://localhost:3333`).

```bash
cd spacex-frontend
npm install
cp .env.example .env   # ajuste VITE_API_URL se o backend estiver em outro endereço
npm run dev            # http://localhost:5173
```

As duas versões do teste A/B podem ser vistas direto: `http://localhost:5173/?ab=test` (com imagem) e `?ab=control` (sem imagem).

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
| `VITE_HOTJAR_ID`    | vazio                      | Site ID do Hotjar; vazio = Hotjar desligado                    |

Variáveis `VITE_*` são embutidas no código no momento do build e ficam **públicas** no navegador. Só valores públicos entram aqui.

---

## Teste A/B

|                  |                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| **Hipótese**     | Mostrar a imagem do foguete no destaque aumenta o interesse pelo próximo lançamento.                   |
| **Feature flag** | `hero-image`, variantes `control` (sem imagem) e `test` (com imagem), 50/50                            |
| **Métrica**      | evento `launch_details_clicked` (clique em "Ver detalhes"), com `launch_id`, `launch_name` e `section` |
| **Exposição**    | `$feature_flag_called` / `$experiment_exposure`, enviado pelo SDK quando a variante é lida             |

Cuidados de implementação (`src/analytics/heroVariant.ts`):

- **Sem flicker:** enquanto a variante não chega, o destaque mostra um esqueleto, nunca uma das versões.
- **Tempo limite de 2 s:** se o PostHog não responder (lento ou bloqueado), mostra o controle e a pessoa não conta como exposta.
- **Variante congelada:** decidida uma vez, não muda durante a visita.
- **`hero_variant_shown`:** propriedade anexada a todos os eventos com a variante realmente exibida; também enviada ao Hotjar (`hero_variant_test` / `hero_variant_control`) para filtrar gravações.
- **`?ab=test|control`:** força a variante para demonstração, sem enviar nada ao PostHog.
- **Sem chave:** controle imediato; o site funciona normalmente.

Para ativar: criar no PostHog um experimento com a flag `hero-image` e a métrica `launch_details_clicked`, e preencher `VITE_POSTHOG_KEY`.

---

## Arquitetura

```
src/
├── main.tsx                  ponto de entrada: inicia o analytics e monta o provider
├── App.tsx                   página única com as 4 seções
├── config/env.ts             leitura das variáveis VITE_*
├── api/
│   ├── types.ts              contrato com o backend (Launch, PaginatedLaunches...)
│   └── client.ts             chamadas HTTP ao backend + ApiError
├── hooks/
│   ├── useLaunches.ts        hooks de dados (React Query) e chaves de cache
│   └── useNow.ts             relógio para a contagem regressiva
├── analytics/
│   ├── posthog.ts            PostHog: inicialização, nomes de flags/eventos, track()
│   ├── heroVariant.ts        teste A/B: decide e congela a variante do destaque
│   └── hotjar.ts             Hotjar
├── lib/                      funções puras: datas, contagem regressiva, agrupamento por mês, status, React Query
├── components/               NextLaunchHero, LaunchTimeline, LaunchCard, LaunchDetails, StatsBar, ...
└── test/                     setup dos testes e dados de exemplo
```

Fluxo: **componente → hook (React Query) → `api/client.ts` → spacex-backend**. Os componentes não sabem como os dados são buscados; o cliente HTTP não sabe nada de React.

### Decisões principais

- **Vite** (SPA) em vez de Next.js: o desafio pede frontend e backend separados; uma SPA deixa a fronteira clara.
- **TanStack Query** para dados do servidor: carregando/erro, cache (60 s, alinhado ao `Cache-Control` do backend), novas tentativas só para erros 5xx/rede e paginação sem "piscar" (`keepPreviousData`).
- **Tipos próprios** (`api/types.ts`) em vez de importar do backend: os projetos não compartilham código; o contrato é a API HTTP.
- **Analytics atrás de uma fachada** (`analytics/`): componentes usam `track()` e constantes; sem chave configurada, nada é enviado e o site funciona normalmente.
- **Hook próprio para o A/B** em vez de `useFeatureFlagVariantKey`: permite tempo limite, variante congelada e override sem exposição.
- **CSS Modules**: estilos isolados por componente, sem dependência extra. O tema "mission control" (céu estrelado, desenho do planeta, linha do tempo) é todo feito em CSS, sem imagens nem bibliotecas.
- **Datas respeitando a precisão:** um lançamento previsto para "março de 2027" não aparece como "1 de março às 00:00", e a contagem regressiva só aparece quando a hora é exata.
- **Status traduzido pelo id da LL2**, que é estável, e não pelo texto.

---

## Testes

41 testes (Vitest + Testing Library + jsdom). Nenhum acessa a rede: o `fetch` e o PostHog são substituídos por versões falsas.

- `App.test.tsx`: a página inteira (as 4 seções, troca de página, erro com "Tentar novamente", destaque com e sem imagem).
- `analytics/heroVariant.test.ts`: variante do PostHog, variante congelada, tempo limite (relógio falso), falha ao carregar flags, PostHog desligado e `?ab=`.
- `components/LaunchDetails.test.tsx`: abrir envia `launch_details_clicked` uma vez; fechar não envia.
- `api/client.test.ts`, `lib/*.test.ts`, `config/env.test.ts`: cliente HTTP e funções puras (datas, contagem, agrupamento por mês com fuso, status).

---

## Acessibilidade

Seções nomeadas, `role="status"`/`"alert"`/`"timer"`, botão "Ver detalhes" com `aria-expanded`/`aria-controls`, textos alternativos, foco visível, `prefers-reduced-motion`, status com texto além da cor e layout responsivo.

---

## Limitações conhecidas

- O pacote final tem ~645 kB (~214 kB comprimido), dos quais ~415 kB são do `posthog-js`. Otimização possível: carregar o PostHog de forma assíncrona (`import()` dinâmico), depois da primeira renderização.
- A variante é decidida no navegador: na primeira visita, o destaque pode ficar até ~2 s no esqueleto. Decidir no servidor/edge (`bootstrap` do PostHog) eliminaria a espera.
- "Ver detalhes" expande no lugar; não há URL própria por lançamento.
- As fotos vêm da LL2 e muitas vezes são genéricas (a mesma foto para lançamentos do mesmo foguete e plataforma); por isso mostramos o crédito e não as chamamos de "foto da missão".
