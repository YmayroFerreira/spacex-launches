# Lançamentos da SpaceX — Desafio Técnico

Uma API e um site que mostram os lançamentos da **SpaceX** a partir da [Launch Library 2](https://thespacedevs.com/llapi) (LL2):

- próximo lançamento;
- último lançamento;
- próximos lançamentos;
- lançamentos passados.

Além disso: um **teste A/B com PostHog**, o script do **Hotjar** (hoje Contentsquare), **deploy** e **testes automatizados** nos dois projetos.

Este README explica **o que foi feito e por quê**. Os detalhes técnicos de cada lado (rotas, formatos, variáveis, estrutura de pastas) estão nos READMEs do [backend](spacex-backend/README.md) e do [frontend](spacex-frontend/README.md).

---

## No ar

| | Endereço |
|---|---|
| **Site** | https://spacex-launches-beta.vercel.app |
| **API** | https://spacex-launches-api.onrender.com (por exemplo, [`/launches/next`](https://spacex-launches-api.onrender.com/launches/next)) |

- As duas versões do teste A/B podem ser vistas direto: [`?ab=control`](https://spacex-launches-beta.vercel.app/?ab=control) (destaque clássico) e [`?ab=test`](https://spacex-launches-beta.vercel.app/?ab=test) ("modo missão"). Sem `?ab=`, quem decide a versão é o sorteio do PostHog.
- A API roda no plano gratuito do Render, que "dorme" após 15 minutos sem acesso. A primeira visita depois disso pode levar cerca de 1 minuto; o site avisa quando a espera passa de 6 segundos.

---

## Como cada item do desafio foi atendido

| Pedido | Como foi atendido |
|---|---|
| API que consome a LL2 filtrando a SpaceX | [`spacex-backend`](spacex-backend): Node.js + Fastify. Filtro `lsp__id=121` (o id da SpaceX na LL2) |
| Próximo, último, próximos e passados | `GET /launches/next`, `/latest`, `/upcoming?page=N` e `/past?page=N` |
| Frontend em React que usa essa API | [`spacex-frontend`](spacex-frontend): React 19 + Vite. Conversa só com o nosso backend, nunca com a LL2 |
| Teste A/B com PostHog | Feature flag `hero-layout`: dois desenhos do destaque da página inicial, medindo o clique que abre os detalhes ([seção abaixo](#teste-ab)) |
| Frontend e backend separados | Mesmo repositório, mas projetos independentes: cada um com o próprio `package.json`, dependências, CI e deploy, sem código compartilhado. A única ligação é a API HTTP |
| README / TypeScript | Este README e um por projeto. TypeScript em modo `strict` nos dois |
| Testes (opcional) | 144 testes (56 no backend, 88 no frontend), rodando no CI a cada push |
| Bônus: Hotjar | Integrado pela **Contentsquare**, que incorporou o Hotjar ([seção abaixo](#hotjar-agora-contentsquare)) |
| Bônus: deploy | Backend no Render e frontend na Vercel, com a configuração versionada no repositório |
| Bônus: compilado dos dados | Em andamento: depende de tráfego real no site publicado |

---

## Arquitetura

```
[navegador: spacex-frontend] ──HTTP──> [spacex-backend] ──HTTP──> [Launch Library 2]
            │                                 │
            ├──> PostHog (A/B e eventos)    [cache em memória]
            └──> Contentsquare (gravações e mapas de calor)
```

**Por que um backend no meio, em vez de o site chamar a LL2 direto?**

1. **A cota da LL2.** O plano gratuito aceita cerca de **15 requisições por hora**. Se cada visitante chamasse a LL2, o site pararia com poucos acessos. Com o backend no meio, uma busca guardada em cache serve a todos os visitantes.
2. **Um formato próprio.** A LL2 devolve um JSON grande e aninhado. O backend entrega só o necessário, com nomes claros (`date`, `rocket`, `imageUrl`...). Se a LL2 mudar, só o backend muda; o site nem percebe.
3. **Separação de verdade.** O frontend tem os próprios tipos (`api/types.ts`) em vez de importar os do backend. O contrato entre os dois é só a API HTTP, como o desafio pede.

---

## Backend

Fastify + TypeScript, organizado em camadas, cada uma com uma responsabilidade:

```
routes   → lê e valida a requisição, responde (sem regra de negócio)
service  → regras: cache, paginação, próximo/último
client   → fala com a LL2: monta a URL, faz a chamada com tempo limite, valida a resposta
mapper   → converte o formato da LL2 para o nosso
```

**Por quê:** cada peça pode ser entendida, testada e trocada sozinha. O service recebe o client por parâmetro (injeção de dependência), então os testes usam um client falso e **nenhum teste depende da internet**.

### Proteger a cota da LL2 (o problema central do backend)

- **Cache em memória com validade de 10 minutos**, por lista e página.
- **Uma busca só para pedidos simultâneos:** se 10 pessoas chegam juntas com o cache vazio, sai 1 chamada à LL2, não 10.
- **Dado vencido em vez de erro:** se a LL2 cair, a API devolve o último dado que tinha (*stale-if-error*). Para lançamentos, um dado de alguns minutos atrás é melhor que uma tela de erro.
- **Tamanho de página fixo (10), definido pelo servidor.** Na primeira versão, o cliente escolhia o tamanho, e cada combinação de página e tamanho virava uma chamada nova à LL2. Com o tamanho fixo, `/next` e `/latest` reaproveitam a página 1 das listas.
- **Reaproveitamento por id:** todo lançamento que vem numa lista já fica guardado pelo id. Abrir os detalhes de um lançamento que apareceu na tela não gasta cota.

Na prática: 6 chamadas repetidas à API geraram 2 à LL2. A primeira levou ~2 s; as seguintes, ~3 ms.

### Outras decisões

| Decisão | Por quê |
|---|---|
| **Fastify** (e não Express ou NestJS) | Já traz log, tratamento de erros, suporte a TypeScript e teste sem abrir porta (`app.inject`). NestJS seria pesado para 5 rotas |
| **Zod** nas bordas | O TypeScript não existe quando o código roda. O Zod confere em tempo real o que vem de fora: variáveis de ambiente, parâmetros da URL (`page` ≥ 1, `id` precisa ser UUID) e a resposta da LL2 |
| **Variáveis de ambiente validadas na partida** | Com uma configuração inválida, o servidor nem liga, e mostra uma mensagem dizendo qual variável está errada, em vez de quebrar depois |
| **Erros com significado + um tratador central** | O código lança `NotFoundError` ou `UpstreamError`, e um único tratador decide a resposta: 400, 404, 502 (a LL2 falhou) ou 503 (a LL2 limitou o uso). Erros inesperados viram 500 sem expor detalhes internos |
| **CORS restrito e limite por IP** | Só o endereço do site pode chamar a API, e só com `GET`. O limite por IP (100/min) protege a nossa API. Ele **não** protege a cota da LL2: quem faz isso é o cache |
| **Cache em memória** (e não Redis) | A API roda numa instância só. Com várias, a troca por Redis ficaria isolada na classe `TtlCache` |

Rotas, formatos de resposta, erros e variáveis: [spacex-backend/README.md](spacex-backend/README.md).

---

## Frontend

React 19 + Vite + TypeScript. Páginas:

| Endereço | Página |
|---|---|
| `/` | destaque do próximo lançamento (com contagem regressiva), último lançamento e prévias de 5 itens de cada lista |
| `/proximos?pagina=N` e `/passados?pagina=N` | listas completas, paginadas |
| `/lancamento/:id` | detalhes de um lançamento: foto, missão, ficha técnica |

| Decisão | Por quê |
|---|---|
| **Vite** (e não Next.js) | Next.js tem servidor próprio e misturaria frontend e backend, que o desafio pede separados. Um site estático em Vite deixa essa fronteira clara |
| **TanStack Query** para os dados da API | Resolve carregando/erro, cache, novas tentativas (só em erro de servidor ou de rede, nunca em 404) e troca de página sem a tela "piscar". Feito à mão com `useEffect`, cada tela reimplementaria isso |
| **React Router, com a página da lista na URL** (`?pagina=3`) | O link pode ser compartilhado, o F5 não perde a página e o "voltar" do navegador funciona. A página de detalhes ganhou endereço próprio pelo mesmo motivo |
| **Nenhuma chamada repetida à API** | A prévia de 5 itens sai da mesma página 1 que as listas completas usam, e a página de detalhes abre com o dado que já estava na lista. Só um link direto para um lançamento chama `GET /launches/:id` |
| **Analytics atrás de uma fachada** (`track()`) | Os componentes não conhecem o PostHog. Trocar de ferramenta muda um arquivo, e sem chave configurada o site funciona normalmente, sem enviar nada |
| **Datas respeitando a precisão da LL2** | Um lançamento previsto só para "março de 2027" não aparece como "1º de março às 00:00", e a contagem regressiva só aparece quando a hora é exata |
| **CSS Modules e tema visual próprio** (painel de controle de missão) | Sem biblioteca de componentes: para uma página, nenhuma das avaliadas compensava o peso. As cores de status seguem o [Astro UXDS](https://www.astrouxds.com/), um design system de controle de missão |
| **Acessibilidade** | HTML com significado, contagem regressiva com `role="timer"` e uma frase legível por leitor de tela, nomes únicos nos links "Ver detalhes", foco visível e animações desligadas para quem pede menos movimento |

Estrutura de pastas e demais decisões: [spacex-frontend/README.md](spacex-frontend/README.md).

---

## Teste A/B

| | |
|---|---|
| **Hipótese** | Um destaque mais imersivo e com uma chamada clara aumenta os cliques que levam aos detalhes do próximo lançamento |
| **Controle (A)** | destaque clássico: texto à esquerda, ficha técnica (foguete, local, órbita) e um link "Ver detalhes" |
| **Teste (B)** | "modo missão": foto do foguete ao fundo, tudo centralizado, contagem regressiva gigante e um botão laranja "Acompanhar lançamento" |
| **Divisão** | 50% / 50%, pela feature flag `hero-layout` do PostHog |
| **Métrica** | funil: das pessoas expostas a cada versão, quantas clicaram para abrir os detalhes (evento `launch_details_clicked`) |

**Por que um redesenho, e não só "imagem × sem imagem":** a primeira versão do teste mudava só a foto, e a diferença quase não se via. O redesenho é impossível de não notar. A contrapartida é conhecida: se B ganhar, sabemos que **o conjunto** funciona, mas não qual peça fez a diferença. O próximo passo seria isolar uma mudança por teste (por exemplo, só o botão laranja no desenho clássico).

**As duas versões medem exatamente o mesmo clique.** O link e o botão são o mesmo componente, com o mesmo evento e o mesmo destino; só mudam o texto e a aparência.

**Cuidados para o resultado valer:**

- **Sem *flicker*:** enquanto a variante não chega, o destaque mostra "Carregando…". Ninguém vê uma versão e, um instante depois, a outra.
- **Tempo limite de 2 s:** se o PostHog estiver lento ou bloqueado (bloqueadores de anúncio fazem isso), aparece o controle, e essa pessoa não conta como exposta.
- **Variante congelada durante a visita:** ela não muda se as flags forem recarregadas nem ao voltar da página de detalhes.
- **`hero_variant_shown`:** cada evento leva a versão que a pessoa **realmente viu**. Isso permite conferir se o tempo limite está distorcendo o experimento.
- **`?ab=test` e `?ab=control`:** mostram cada versão em demonstrações sem enviar nada ao PostHog, para não sujar os dados.

O código está em [`spacex-frontend/src/analytics/heroVariant.ts`](spacex-frontend/src/analytics/heroVariant.ts), e os dois desenhos em [`NextLaunchHero.tsx`](spacex-frontend/src/components/NextLaunchHero/NextLaunchHero.tsx).

---

## Hotjar, agora Contentsquare

O Hotjar foi incorporado à Contentsquare e não aceita mais contas novas: o cadastro gratuito hoje é feito na Contentsquare, e o produto (gravações de sessão e mapas de calor) é o mesmo. Por isso a integração usa a tag da Contentsquare ([`analytics/contentsquare.ts`](spacex-frontend/src/analytics/contentsquare.ts)):

- O script só é carregado quando o ID da tag está configurado; sem ele, nada é baixado.
- Cada visita leva a variante do A/B (variável `hero_variant`). Assim dá para filtrar gravações e mapas de calor por versão e ver **como** cada grupo usa a página. O PostHog responde **quantos** clicaram.
- **Trocas de página:** a primeira versão avisava a ferramenta a cada troca de página do site. Depois do deploy, analisando as requisições do site no ar, vimos que a própria tag já registra essas trocas. Cada página era contada duas vezes, e o aviso foi removido.

---

## Qualidade

- **144 testes automatizados**, nenhum dependendo da internet:
  - no backend (Vitest, ~98% de cobertura de linhas): respostas reais da LL2 gravadas, peças falsas injetadas e um relógio falso para testar o vencimento do cache sem esperar;
  - no frontend (Vitest + Testing Library): os testes procuram elementos como o usuário vê a tela (papéis e textos). Um teste percorre o app inteiro com as rotas reais e um backend falso.
- **Lint e formatação com Biome**, a mesma ferramenta e configuração nos dois projetos.
- **CI no GitHub Actions:** a cada push, tipos, lint, testes e build do projeto que mudou.
- **Deploy só com o CI verde:** o Render espera o CI passar antes de publicar.
- **Commits no padrão Conventional Commits** (`feat`, `fix`, `docs`, `refactor`).
- **Código sem comentários:** o que o código faz fica nos nomes e nos testes, e o porquê das decisões fica nos READMEs. Ficaram só as diretivas que têm efeito, como os `biome-ignore`.

---

## Deploy

| Parte | Onde | Configuração |
|---|---|---|
| Backend | [Render](https://render.com), plano gratuito | [`render.yaml`](render.yaml): o deploy descrito como código (pasta, build, verificação em `/health`, variáveis) |
| Frontend | [Vercel](https://vercel.com) | [`spacex-frontend/vercel.json`](spacex-frontend/vercel.json) + variáveis `VITE_*` no painel |

- Cada plataforma só publica quando a pasta dela muda.
- O `vercel.json` redireciona qualquer endereço para o `index.html`. Sem isso, abrir `/lancamento/...` direto daria 404, porque quem conhece as rotas é o React Router, no navegador.
- Variáveis `VITE_*` ficam visíveis no navegador, então só entram valores públicos: o endereço da API, a chave pública do PostHog e o ID da tag da Contentsquare.

---

## Rodando localmente

Requisito: **Node.js 22+**.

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

O PostHog e a Contentsquare ficam desligados sem as chaves no `.env`, e o site funciona normalmente sem eles. Em cada projeto, `npm run check` roda tipos, lint e testes (o mesmo que o CI).

---

## Limitações e próximos passos

| Limitação | O que eu faria |
|---|---|
| O cache em memória recomeça vazio quando o Render "dorme" e não é compartilhado entre instâncias | Redis, se a API precisasse de mais de uma instância |
| O A/B é decidido no navegador: na primeira visita, o destaque pode ficar até ~2 s em "Carregando…" | Decidir a variante no servidor e entregá-la pronta (`bootstrap` do PostHog) |
| O teste B muda várias coisas ao mesmo tempo | Testes seguintes isolando uma mudança por vez |
| O `posthog-js` é a maior parte do pacote do site (~415 kB) | Carregá-lo depois da primeira renderização (`import()` dinâmico) |
| Os tipos da API existem duas vezes (backend e frontend) | Gerar os dois a partir de uma especificação OpenAPI |
| Sem documentação interativa da API | OpenAPI/Swagger |
