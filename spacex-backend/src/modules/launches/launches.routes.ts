import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { LaunchesService } from './launches.service.js';

/**
 * Camada HTTP: lê e valida a requisição, chama o service e responde.
 * Não tem regra de negócio. Erros sobem para o tratador global em app.ts.
 */

// Só a página é aceita. O tamanho é fixo no servidor (PAGE_SIZE no service);
// outros parâmetros, como ?limit, são ignorados (o Zod descarta chaves desconhecidas).
const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

// Os ids da LL2 são UUIDs. Validar aqui recusa (400) qualquer outra coisa antes de chegar à LL2,
// o que também impede montar URLs estranhas com o id.
const idParamsSchema = z.object({
  id: z.uuid(),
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

  // Rota com parâmetro: o Fastify dá prioridade às rotas fixas acima (/next, /latest...),
  // então "/launches/next" nunca é confundido com um id.
  app.get('/:id', async (request) => {
    const { id } = idParamsSchema.parse(request.params);
    return { data: await service.getById(id) };
  });
};
