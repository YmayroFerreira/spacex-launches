import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, type LaunchesService, MAX_PAGE_SIZE } from './launches.service.js';

/**
 * Camada HTTP: lê e valida a requisição, chama o service e responde.
 * Não tem regra de negócio. Erros sobem para o tratador global em app.ts.
 */

const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export interface LaunchesRoutesOptions {
  service: LaunchesService;
}

export const launchesRoutes: FastifyPluginAsync<LaunchesRoutesOptions> = async (app, { service }) => {
  // Respostas de sucesso podem ficar 60s no cache do navegador/CDN.
  app.addHook('onSend', async (_request, reply, payload) => {
    if (reply.statusCode === 200) {
      reply.header('Cache-Control', 'public, max-age=60');
    }
    return payload;
  });

  app.get('/next', async () => ({ data: await service.getNext() }));

  app.get('/latest', async () => ({ data: await service.getLatest() }));

  app.get('/upcoming', async (request) => service.getUpcoming(pageQuerySchema.parse(request.query)));

  app.get('/past', async (request) => service.getPast(pageQuerySchema.parse(request.query)));
};
