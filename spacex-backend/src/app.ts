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

export async function buildApp(env: Env, dependencies: Partial<AppDependencies> = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { level: env.LOG_LEVEL },
    trustProxy: env.TRUST_PROXY,
  });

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

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    allowList: (request) => request.url === '/health',
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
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

    const { statusCode, message } = error as { statusCode?: unknown; message?: unknown };
    if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        error: STATUS_CODES[statusCode] ?? 'Error',
        message: typeof message === 'string' ? message : 'Requisição inválida',
      });
    }

    request.log.error({ err: error }, 'Erro inesperado');
    return reply.status(500).send({ error: 'Internal Server Error', message: 'Erro interno do servidor' });
  });

  await app.register(rootRoutes);
  await app.register(healthRoutes);
  await app.register(launchesRoutes, { prefix: '/launches', service: launchesService });

  return app;
}
