import { STATUS_CODES } from 'node:http';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import type { Env } from './config/env.js';
import { NotFoundError, UpstreamError } from './lib/errors.js';
import { launchesRoutes } from './modules/launches/launches.routes.js';
import { createLaunchesService, type LaunchesService } from './modules/launches/launches.service.js';
import { createLl2Client } from './modules/launches/ll2.client.js';
import { healthRoutes } from './routes/health.js';
import { rootRoutes } from './routes/root.js';

export interface AppDependencies {
  launchesService: LaunchesService;
}

/**
 * Monta a aplicação sem iniciar o servidor.
 * Separar "montar" de "escutar a porta" permite testar as rotas com app.inject(),
 * sem abrir porta de rede.
 *
 * `dependencies` permite que os testes troquem peças reais por falsas.
 */
export async function buildApp(env: Env, dependencies: Partial<AppDependencies> = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: env.LOG_LEVEL },
    // Atrás de um proxy, o IP da conexão é o do proxy; o do cliente vem no cabeçalho X-Forwarded-For.
    trustProxy: env.TRUST_PROXY,
  });

  // Composição: aqui as peças reais são criadas e ligadas umas às outras.
  const launchesService =
    dependencies.launchesService ??
    createLaunchesService({
      client: createLl2Client({
        baseUrl: env.LL2_BASE_URL,
        spacexId: env.LL2_SPACEX_ID,
        timeoutMs: env.LL2_TIMEOUT_MS,
      }),
      cacheTtlMs: env.CACHE_TTL_SECONDS * 1000,
      logger: app.log,
    });

  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    methods: ['GET'],
  });

  // Limite por IP: protege a NOSSA API contra excesso de tráfego de um mesmo cliente.
  // Não protege a cota da LL2 (15 req/h): para isso o cache precisa buscar em blocos fixos (ver GUIA-BACKEND 7.3).
  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    allowList: (request) => request.url === '/health', // a checagem da plataforma de deploy não conta
    // O objeto devolvido aqui é lançado como erro e passa pelo setErrorHandler abaixo.
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      // context.ttl = milissegundos até a janela reiniciar.
      message: `Muitas requisições. Tente novamente em ${Math.ceil(context.ttl / 1000)} segundos.`,
    }),
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Parâmetros inválidos',
        issues: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      });
    }

    if (error instanceof NotFoundError) {
      return reply.status(404).send({ error: 'Not Found', message: error.message });
    }

    if (error instanceof UpstreamError) {
      request.log.error({ err: error, upstreamStatus: error.upstreamStatus }, 'Falha ao consultar a Launch Library 2');
      return reply.status(error.statusCode).send({
        error: error.statusCode === 503 ? 'Service Unavailable' : 'Bad Gateway',
        message: error.message,
      });
    }

    // Outros erros 4xx (ex.: 429 do limite por IP) seguem com o status original.
    const { statusCode, message } = error as { statusCode?: unknown; message?: unknown };
    if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        error: STATUS_CODES[statusCode] ?? 'Error',
        message: typeof message === 'string' ? message : 'Requisição inválida',
      });
    }

    // Qualquer outro erro é inesperado: registra no log e não expõe detalhes internos ao cliente.
    request.log.error({ err: error }, 'Erro inesperado');
    return reply.status(500).send({ error: 'Internal Server Error', message: 'Erro interno do servidor' });
  });

  await app.register(rootRoutes);
  await app.register(healthRoutes);
  await app.register(launchesRoutes, { prefix: '/launches', service: launchesService });

  return app;
}
