# Lançamentos da SpaceX — Desafio Técnico

API e frontend que mostram os lançamentos da **SpaceX** a partir da [Launch Library 2](https://thespacedevs.com/llapi):

- próximo lançamento;
- último lançamento;
- próximos lançamentos;
- lançamentos passados.

## No ar

| | Endereço |
|---|---|
| **Site** | https://spacex-launches-beta.vercel.app |
| **API** | https://spacex-launches-api.onrender.com (rotas: `/launches/next`, `/launches/latest`, `/launches/upcoming`, `/launches/past`, `/health`) |

- As duas versões do teste A/B podem ser vistas direto: [`?ab=control`](https://spacex-launches-beta.vercel.app/?ab=control) (destaque clássico) e [`?ab=test`](https://spacex-launches-beta.vercel.app/?ab=test) ("modo missão"). Sem `?ab=`, a versão é sorteada pelo PostHog.
- A API roda no plano gratuito do Render, que "dorme" após 15 minutos sem acesso: a primeira visita depois disso pode levar cerca de 1 minuto (o site avisa quando a espera passa de 6 segundos).

| Pasta | O que é | Stack |
|---|---|---|
| [`spacex-backend/`](spacex-backend) | API que consome a LL2, filtra a SpaceX, faz cache e entrega um formato próprio | Node.js, TypeScript, Fastify, Zod, Vitest |
| [`spacex-frontend/`](spacex-frontend) | Interface que consome a API acima | React, TypeScript, Vite, TanStack Query, React Router, PostHog, Contentsquare (Hotjar), Vitest |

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

## Deploy

| Parte | Onde | Configuração |
|---|---|---|
| Backend | [Render](https://render.com) (plano gratuito) | [`render.yaml`](render.yaml): Blueprint com a pasta do serviço, build, `/health` e variáveis |
| Frontend | [Vercel](https://vercel.com) | [`spacex-frontend/vercel.json`](spacex-frontend/vercel.json) + variáveis `VITE_*` no painel |

- Cada plataforma só publica quando a pasta dela muda: o Render usa o `rootDir`, e a Vercel pula o build (`ignoreCommand`) quando o commit não mexe no frontend.
- O Render só publica depois que o CI do GitHub passa (`autoDeployTrigger: checksPass`).
- **Plano gratuito do Render:** o serviço "dorme" após 15 minutos sem acesso, e a primeira requisição depois disso leva cerca de 1 minuto. O cache fica na memória, então também recomeça vazio.
