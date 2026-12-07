import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { LaunchesService } from './launches.service.js';

const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

const idParamsSchema = z.object({
  id: z.uuid(),
});

export interface LaunchesRoutesOptions {
  service: LaunchesService;
}

export const launchesRoutes: FastifyPluginAsync<LaunchesRoutesOptions> = async (app, { service }) => {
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

  app.get('/:id', async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    return { data: await service.getById(id) };
  });
};
