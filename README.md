# Lançamentos da SpaceX — Desafio Técnico

API e frontend que mostram os lançamentos da **SpaceX** a partir da [Launch Library 2](https://thespacedevs.com/llapi):

- próximo lançamento;
- último lançamento;
- próximos lançamentos;
- lançamentos passados.

| Pasta | O que é | Stack |
|---|---|---|
| [`spacex-backend/`](spacex-backend) | API que consome a LL2, filtra a SpaceX, faz cache e entrega um formato próprio | Node.js, TypeScript, Fastify, Zod, Vitest |
| [`spacex-frontend/`](spacex-frontend) | Interface que consome a API acima | React, TypeScript, Vite, TanStack Query, React Router, PostHog, Hotjar, Vitest |

Os dois projetos ficam no mesmo repositório, mas são **independentes**: cada um tem o próprio `package.json`, as próprias dependências e o próprio CI, e não compartilham código. A única ligação entre eles é a API HTTP.

```
[spacex-frontend] ──HTTP──> [spacex-backend] ──HTTP──> [Launch Library 2]
                                  │
                               [cache]
```

## Rodando tudo localmente

Requisitos: **Node.js 22+**.

```bash
# Terminal 1 — backend (http://localhost:3333)
cd spacex-backend
npm install
npm run dev

# Terminal 2 — frontend (http://localhost:5173)
cd spacex-frontend
npm install
cp .env.example .env
npm run dev
```

Detalhes de cada parte, decisões e limitações estão nos READMEs de [`spacex-backend`](spacex-backend/README.md) e [`spacex-frontend`](spacex-frontend/README.md).

## Status

- [x] Backend: 4 rotas + busca por id, cache, tratamento de erros, limite por IP, testes, CI
- [x] Frontend: as 4 informações, destaque com contagem regressiva, páginas "Ver todos" com paginação na URL, página de detalhes de cada lançamento, testes, CI
- [x] Teste A/B com PostHog (flag `hero-image`, métrica `launch_details_clicked`); ativa ao configurar a chave
- [x] Bônus: Hotjar (ativa ao configurar o Site ID)
- [ ] Bônus: deploy
- [ ] Bônus: compilado dos dados do PostHog e do Hotjar
