# Lançamentos da SpaceX — Desafio Técnico

Uma API e um site que mostram os lançamentos da **SpaceX** a partir da [Launch Library 2](https://thespacedevs.com/llapi) (LL2): próximo lançamento, último lançamento, próximos lançamentos e lançamentos passados. Inclui um teste A/B com PostHog, o script do Hotjar (hoje Contentsquare), deploy e testes automatizados.

| | Endereço |
|---|---|
| **Site** | https://spacex-launches-beta.vercel.app |
| **API** | https://spacex-launches-api.onrender.com (por exemplo, [`/launches/next`](https://spacex-launches-api.onrender.com/launches/next)) |
| **Versões do A/B** | [`?ab=control`](https://spacex-launches-beta.vercel.app/?ab=control) e [`?ab=test`](https://spacex-launches-beta.vercel.app/?ab=test) |

> A API roda no plano gratuito do Render, que "dorme" após 15 minutos sem acesso: a primeira visita depois disso pode levar cerca de 1 minuto.

## O desafio, item por item

| Pedido | Como foi atendido |
|---|---|
| API que consome a LL2 filtrando a SpaceX | [`spacex-backend`](spacex-backend): Node.js + Fastify, filtro `lsp__id=121` |
| Próximo, último, próximos e passados | `GET /launches/next`, `/latest`, `/upcoming?page=N` e `/past?page=N` |
| Frontend em React que usa essa API | [`spacex-frontend`](spacex-frontend): React 19 + Vite |
| Teste A/B com PostHog | Dois desenhos do destaque da página inicial (flag `hero-layout`), medindo o clique que abre os detalhes |
| Frontend e backend separados | Mesmo repositório, projetos independentes: dependências, CI e deploy próprios, sem código compartilhado |
| README e TypeScript | Este README e um por projeto; TypeScript `strict` nos dois |
| Testes (opcional) | 144 testes (56 no backend, 88 no frontend), rodando no CI a cada push |
| Bônus: Hotjar | Via **Contentsquare**: o Hotjar foi incorporado a ela e não aceita mais contas novas |
| Bônus: deploy | Backend no Render e frontend na Vercel |
| Bônus: compilado dos dados | Em andamento: depende de tráfego real no site |

## Arquitetura

```
[spacex-frontend] ──HTTP──> [spacex-backend] ──HTTP──> [Launch Library 2]
      │                           │
      ├─> PostHog              [cache]
      └─> Contentsquare
```

O site nunca chama a LL2 direto. O backend fica no meio por dois motivos:

- **A cota da LL2:** o plano gratuito aceita cerca de 15 requisições por hora. Com o cache do backend, uma busca serve a todos os visitantes.
- **Um contrato próprio:** o backend entrega só o necessário, num formato nosso. Se a LL2 mudar, o site não percebe.

## Backend

Fastify + TypeScript, em camadas: **rotas** (validam e respondem) → **service** (regras e cache) → **client** (chama a LL2) → **mapper** (converte para o nosso formato).

- **Cache pensado para a cota da LL2:** validade de 10 minutos, uma busca só para pedidos simultâneos, dado vencido em vez de erro quando a LL2 cai, e página de tamanho fixo para que o cliente não gere chamadas novas.
- **Zod nas bordas:** valida variáveis de ambiente (o servidor nem liga se houver erro), parâmetros da URL e a resposta da LL2.
- **Erros com significado e um tratador único:** 400, 404, 502 (a LL2 falhou) ou 503 (a LL2 limitou o uso), sem expor detalhes internos.
- **Testável sem internet:** o service recebe o client por parâmetro (injeção de dependência).

Rotas, formatos, cache e variáveis: **[spacex-backend/README.md](spacex-backend/README.md)**.

## Frontend

React 19 + Vite + TypeScript, com TanStack Query para os dados e React Router para as páginas (`/`, `/proximos`, `/passados` e `/lancamento/:id`).

- **Vite em vez de Next.js:** um site estático deixa clara a separação do backend que o desafio pede.
- **Página da lista na URL** (`?pagina=3`): o link pode ser compartilhado, e o F5 e o "voltar" funcionam.
- **Nenhuma chamada repetida à API:** a página de detalhes abre com o dado que já estava na lista.
- **Analytics atrás de uma fachada** (`track()`): sem chave configurada, o site funciona normalmente.
- **Teste A/B:**
  - **A:** o destaque clássico.
  - **B:** o "modo missão", com foto ao fundo, contagem gigante e botão laranja.
  - **Métrica:** o clique que abre os detalhes, o mesmo nas duas versões.
  - **Cuidados:** sem *flicker*, tempo limite de 2 s se o PostHog estiver bloqueado, variante fixa durante a visita, e `?ab=` para demonstrar sem sujar os dados.

| A (controle): destaque clássico | B (teste): "modo missão" |
|---|---|
| ![Versão A do destaque: texto à esquerda, ficha técnica e link "Ver detalhes"](docs/ab-control.png) | ![Versão B do destaque: foto do foguete ao fundo, contagem gigante e botão laranja "Acompanhar lançamento"](docs/ab-test.png) |

Páginas, teste A/B em detalhe, Contentsquare e decisões: **[spacex-frontend/README.md](spacex-frontend/README.md)**.

## Rodando localmente

Requisito: **Node.js 22+**.

```bash
# Terminal 1 — backend (http://localhost:3333)
cd spacex-backend && npm install && npm run dev

# Terminal 2 — frontend (http://localhost:5173)
cd spacex-frontend && npm install && cp .env.example .env && npm run dev
```

Sem as chaves no `.env`, o PostHog e a Contentsquare ficam desligados e o site funciona normalmente. Em cada projeto, `npm run check` roda tipos, lint e testes.

## Deploy e qualidade

- **Backend no Render**, configurado no [`render.yaml`](render.yaml). Ele só publica depois que o CI passa.
- **Frontend na Vercel**, configurado no [`vercel.json`](spacex-frontend/vercel.json).
- **CI no GitHub Actions:** tipos, lint (Biome), testes e build do projeto que mudou, a cada push.

## Relatório HeatMap do Hotjar

<img width="1920" height="2430" alt="Page On The Fly - December 9, 2026 - Ymayrô Ferreira-clickRate-2026-12-09" src="https://github.com/user-attachments/assets/5d7af80f-424b-43bb-869d-cad72e09a898" />

