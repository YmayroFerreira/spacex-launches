import type { FastifyPluginAsync } from 'fastify';

/** Página inicial da API: lista as rotas disponíveis para quem abrir a URL no navegador. */
export const rootRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async () => ({
    name: 'spacex-backend',
    description: 'Lançamentos da SpaceX a partir da Launch Library 2',
    endpoints: {
      next: '/launches/next',
      latest: '/launches/latest',
      upcoming: '/launches/upcoming?page=1',
      past: '/launches/past?page=1',
      byId: '/launches/{id}',
      health: '/health',
    },
  }));
};
