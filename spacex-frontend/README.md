# spacex-frontend

Aplicação **React + TypeScript (Vite)** que consome o [`spacex-backend`](../spacex-backend) e mostra:

- o próximo lançamento da SpaceX, em destaque, com contagem regressiva em blocos;
- o último lançamento;
- os 5 próximos lançamentos, numa linha do tempo agrupada por mês, com **Ver todos** (`/proximos`, paginado);
- os 5 lançamentos passados mais recentes, em cards com foto, com **Ver todos** (`/passados`, paginado);
- no topo, o total de próximos e de lançamentos no histórico (do `pagination.total`, sem chamada extra);
- uma **página de detalhes** por lançamento (`/lancamento/:id`): foto, descrição da missão, ficha técnica e contagem regressiva.

| Endereço             | Página                                   |
| -------------------- | ---------------------------------------- |
| `/`                  | página inicial (prévia de 5 por lista)   |
| `/proximos?pagina=N` | todos os próximos lançamentos, paginados |
| `/passados?pagina=N` | todos os lançamentos passados, paginados |
| `/lancamento/:id`    | detalhes de um lançamento                |
| qualquer outro       | "Página não encontrada"                  |

Também inclui um **teste A/B com PostHog** (dois desenhos do destaque: o clássico × o "modo missão") e o script do **Hotjar**, que hoje é a **Contentsquare** (o Hotjar foi incorporado a ela e não aceita mais contas novas).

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

As duas versões do teste A/B podem ser vistas direto: `http://localhost:5173/?ab=test` ("modo missão") e `?ab=control` (destaque clássico).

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

| Variável                    | Padrão                     | Descrição                                                       |
| --------------------------- | -------------------------- | --------------------------------------------------------------- |
| `VITE_API_URL`              | `http://localhost:3333`    | endereço do `spacex-backend`                                    |
| `VITE_POSTHOG_KEY`          | vazio                      | chave pública do projeto no PostHog; vazia = PostHog desligado  |
| `VITE_POSTHOG_HOST`         | `https://us.i.posthog.com` | região do PostHog                                               |
| `VITE_CONTENTSQUARE_TAG_ID` | vazio                      | ID da tag da Contentsquare (o antigo Hotjar); vazio = desligada |

Variáveis `VITE_*` são embutidas no código no momento do build e ficam **públicas** no navegador. Só valores públicos entram aqui.

---

## Teste A/B

|                  |                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Hipótese**     | Um destaque mais imersivo e com uma chamada clara aumenta os cliques que levam aos detalhes do lançamento.                     |
| **Feature flag** | `hero-layout`, variantes `control` e `test`, 50/50                                                                             |
| **Controle (A)** | destaque clássico: texto à esquerda, ficha técnica (foguete, local, órbita), link "Ver detalhes"                               |
| **Teste (B)**    | "modo missão": foto do foguete ao fundo, tudo centralizado, contagem regressiva gigante, botão laranja "Acompanhar lançamento" |
| **Métrica**      | evento `launch_details_clicked` (clique que abre os detalhes, nas duas versões), com `launch_id`, `launch_name` e `section`    |
| **Exposição**    | `$feature_flag_called` / `$experiment_exposure`, enviado pelo SDK quando a variante é lida                                     |

| A (controle)                                                                                           | B (teste)                                                                                                                        |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| ![Versão A do destaque: texto à esquerda, ficha técnica e link "Ver detalhes"](../docs/ab-control.png) | ![Versão B do destaque: foto do foguete ao fundo, contagem gigante e botão laranja "Acompanhar lançamento"](../docs/ab-test.png) |

**Por que um redesenho, e não só "imagem × sem imagem":** a primeira versão mudava só a foto, e a diferença quase não se via. O custo de mudar várias coisas juntas: se B ganhar, sabemos que o conjunto funciona, mas não qual peça fez a diferença. O próximo passo seria isolar uma mudança por teste.

**As duas versões medem o mesmo clique:** o link e o botão são o mesmo componente (`LaunchDetailsLink`), com o mesmo evento e o mesmo destino; só mudam o texto e a aparência.

Cuidados de implementação (`src/analytics/heroVariant.ts`):

- **Sem flicker:** enquanto a variante não chega, o destaque mostra "Carregando…", nunca uma das versões.
- **Tempo limite de 2 s:** se o PostHog não responder (lento ou bloqueado), mostra o controle e a pessoa não conta como exposta.
- **Variante congelada:** decidida uma vez, não muda durante a visita.
- **`hero_variant_shown`:** propriedade anexada a todos os eventos com a variante realmente exibida; também enviada à Contentsquare (variável `hero_variant`) para filtrar gravações e mapas de calor.
- **`?ab=test|control`:** força a variante para demonstração, sem enviar nada ao PostHog.
- **Sem chave:** controle imediato; o site funciona normalmente.

Para ativar: criar no PostHog um experimento com a flag `hero-layout` e a métrica `launch_details_clicked`, e preencher `VITE_POSTHOG_KEY`.

---

## Hotjar, agora Contentsquare

O Hotjar foi incorporado à Contentsquare e não aceita mais contas novas; o produto (gravações de sessão e mapas de calor) é o mesmo. A integração (`src/analytics/contentsquare.ts`):

- carrega a tag só quando `VITE_CONTENTSQUARE_TAG_ID` está configurado;
- envia a variante do A/B como a variável `hero_variant`, para filtrar gravações e mapas de calor por versão. O PostHog mostra **quantos** clicaram; a Contentsquare ajuda a ver **como** cada grupo usa a página;
- não avisa as trocas de página: a própria tag já as registra. Uma primeira versão avisava, e a análise das requisições do site no ar mostrou que cada página era contada duas vezes.

---

## Arquitetura

```
src/
├── main.tsx                  ponto de entrada: inicia o analytics, providers e roteador
├── router.tsx                rotas: /, /proximos, /passados, /lancamento/:id e "não encontrada"
├── App.tsx                   molde comum (Outlet, ScrollRestoration, rodapé)
├── pages/                    HomePage (as 4 seções), LaunchListPage (Ver todos), LaunchPage (detalhes), NotFoundPage, ErrorPage
├── config/env.ts             leitura das variáveis VITE_*
├── api/
│   ├── types.ts              contrato com o backend (Launch, PaginatedLaunches...)
│   └── client.ts             chamadas HTTP ao backend + ApiError
├── hooks/
│   ├── useLaunches.ts        hooks de dados (React Query) e chaves de cache; useLaunch(id) reaproveita as listas
│   ├── usePageParam.ts       página da lista guardada na URL (?pagina=N)
│   ├── useDocumentTitle.ts   título da aba
│   └── useNow.ts             relógio para a contagem regressiva
├── analytics/
│   ├── posthog.ts            PostHog: inicialização, nomes de flags/eventos, track()
│   ├── heroVariant.ts        teste A/B: decide e congela a variante do destaque
│   └── contentsquare.ts      Contentsquare (o antigo Hotjar)
├── lib/                      uma pasta por módulo (nome/nome.ts + nome.test.ts); funções puras: datas, contagem regressiva, agrupamento por mês, status, ficha técnica, endereços
├── components/               uma pasta por componente (Nome/Nome.tsx + .module.css + .test.tsx): NextLaunchHero, LaunchList, Pagination, ...
├── styles/                   estilos usados por vários componentes (moldura HUD, seções)
└── test/                     setup dos testes e dados de exemplo
```

Fluxo: **componente → hook (React Query) → `api/client.ts` → spacex-backend**. Os componentes não sabem como os dados são buscados; o cliente HTTP não sabe nada de React.

### Decisões principais

- **Vite** (SPA) em vez de Next.js: o desafio pede frontend e backend separados; uma SPA deixa a fronteira clara.
- **TanStack Query** para dados do servidor: carregando/erro, cache (60 s, alinhado ao `Cache-Control` do backend), novas tentativas só para erros 5xx/rede e paginação sem "piscar" (`keepPreviousData`).
- **Tipos próprios** (`api/types.ts`) em vez de importar do backend: os projetos não compartilham código; o contrato é a API HTTP.
- **Analytics atrás de uma fachada** (`analytics/`): componentes usam `track()` e constantes; sem chave configurada, nada é enviado e o site funciona normalmente.
- **Hook próprio para o A/B** em vez de `useFeatureFlagVariantKey`: permite tempo limite, variante congelada e override sem exposição.
- **CSS Modules + tema "HUD" próprio** (painel de nave): molduras com cantoneiras em CSS, céu estrelado animado num `<canvas>` escrito à mão (parado para quem pede menos movimento), fontes Orbitron e Space Grotesk servidas pelo próprio site (Fontsource, licença OFL) e cores de status do [Astro UXDS](https://www.astrouxds.com/), o design system de controle de missão. Bibliotecas como Arwes, Cosmic UI e o próprio Astro foram avaliadas e descartadas: alfa, dependência de Tailwind ou peso.
- **Carregamento simples:** "Carregando…" em cada seção e um aviso único quando a espera passa de 6 s (o backend gratuito do Render "acorda" em cerca de 1 minuto).
- **Datas respeitando a precisão:** um lançamento previsto para "março de 2027" não aparece como "1 de março às 00:00", e a contagem regressiva só aparece quando a hora é exata. Lançamentos que só têm trimestre ou ano ganham grupo próprio na linha do tempo ("4º trimestre de 2026"), em vez de cair no grupo de dezembro.
- **Status traduzido pelo id da LL2**, que é estável, e não pelo texto.
- **React Router** para a página de detalhes: endereço próprio (compartilhável), `ScrollRestoration` para voltar ao mesmo ponto da lista. A primeira versão expandia os detalhes dentro do card, o que esticava os cards vizinhos.
- **Página de detalhes sem chamada extra:** o lançamento já carregado numa lista vira o `initialData` da consulta de detalhe; só um link direto chama `GET /launches/:id`.
- **Prévia de 5 na página inicial** cortada no navegador da 1ª página (10, tamanho fixo do backend): zero chamadas a mais, e "Ver todos" abre a 1ª página do cache.
- **Página da lista na URL** (`/proximos?pagina=3`), e não em `useState`: o link compartilhado, o F5 e o "voltar" mostram exatamente a mesma página. Página inexistente redireciona para a última.
- **Paginação com links**: primeira, anterior, próxima e última; números até 5 páginas; acima disso, campo "Página [__] de N" para digitar.
- **`vercel.json`** com _rewrite_ para o `index.html`: sem ele, abrir `/lancamento/...` direto daria 404 na Vercel.

---

## Testes

88 testes (Vitest + Testing Library + jsdom). Nenhum acessa a rede: o `fetch` e o PostHog são substituídos por versões falsas.

- `App.test.tsx`: o app inteiro com as rotas reais num roteador em memória (as 4 seções, troca de página gravada na URL, erro com "Tentar novamente", as duas versões do destaque (A/B), prévia de 5 e "Ver todos", paginação pela URL e pelos links, página inexistente, ida e volta da página de detalhes **sem chamada extra à API**, link direto, 404).
- `components/Pagination/Pagination.test.tsx`: números × campo, destinos dos links, pontas desabilitadas, digitar a página, valor fora do intervalo ou vazio.
- `analytics/heroVariant.test.ts`: variante do PostHog, variante congelada, tempo limite (relógio falso), falha ao carregar flags, PostHog desligado, `?ab=` e variante lembrada ao voltar à página.
- `components/LaunchDetailsLink/LaunchDetailsLink.test.tsx`: link para `/lancamento/:id`; o clique envia `launch_details_clicked` uma vez e abre a página.
- `hooks/useLaunches.test.ts`: busca de um lançamento no cache das listas.
- `api/client.test.ts`, `lib/*/*.test.ts`, `config/env.test.ts`: cliente HTTP e funções puras (datas, contagem, agrupamento por mês com fuso, status, ficha técnica, página da URL).

---

## Acessibilidade

Seções nomeadas, `role="status"`/`"alert"`/`"timer"`, links "Ver detalhes" com nome acessível único, um `<h1>` e um título de aba por página, textos alternativos, foco visível, `prefers-reduced-motion`, status com texto além da cor e layout responsivo.

---

## Limitações conhecidas

- O pacote final tem ~755 kB (~249 kB comprimido), dos quais ~415 kB são do `posthog-js`. Otimização possível: carregar o PostHog de forma assíncrona (`import()` dinâmico), depois da primeira renderização.
- A variante é decidida no navegador: na primeira visita, o destaque pode ficar até ~2 s em "Carregando…". Decidir no servidor/edge (`bootstrap` do PostHog) eliminaria a espera.
- A versão B muda várias coisas ao mesmo tempo (ver "Teste A/B"); os próximos testes isolariam uma mudança por vez.
- Na troca de página, o foco não é movido para o título da página nova (leitores de tela não anunciam a troca sozinhos).
- As fotos vêm da LL2 e muitas vezes são genéricas (a mesma foto para lançamentos do mesmo foguete e plataforma); por isso mostramos o crédito e não as chamamos de "foto da missão".
