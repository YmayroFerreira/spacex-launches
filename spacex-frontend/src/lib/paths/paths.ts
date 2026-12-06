/**
 * Endereços das páginas do frontend, num lugar só: as rotas (router.tsx) e os links
 * usam as mesmas definições, então mudar um endereço não deixa link quebrado.
 */
export const paths = {
  home: '/',
  /** Todos os próximos lançamentos, paginados (?pagina=N). */
  upcoming: '/proximos',
  /** Todos os lançamentos passados, paginados (?pagina=N). */
  past: '/passados',
  /** Padrão da rota (":id" é o parâmetro que a página lê com useParams). */
  launchPattern: 'lancamento/:id',
  /** Endereço da página de um lançamento. encodeURIComponent: o id vai dentro do caminho. */
  launch: (id: string) => `/lancamento/${encodeURIComponent(id)}`,
};
