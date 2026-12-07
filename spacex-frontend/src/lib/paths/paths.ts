export const paths = {
  home: '/',
  upcoming: '/proximos',
  past: '/passados',
  launchPattern: 'lancamento/:id',
  launch: (id: string) => `/lancamento/${encodeURIComponent(id)}`,
};
