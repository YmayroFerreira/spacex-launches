import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { createLaunchesService } from '../src/modules/launches/launches.service.js';
import { createFakeClient } from './helpers.js';

let app: FastifyInstance | undefined;

async function setup(envOverrides: Record<string, string> = {}) {
  const launchesService = createLaunchesService({ client: createFakeClient(), cacheTtlMs: 60_000 });
  app = await buildApp(loadEnv({ NODE_ENV: 'test', ...envOverrides }), { launchesService });
  return app;
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('limite de requisições por IP', () => {
  it('responde 429 depois de passar do limite', async () => {
    const app = await setup({ RATE_LIMIT_MAX: '2' });

    const statuses = [];
    for (let i = 0; i < 3; i++) {
      statuses.push((await app.inject({ method: 'GET', url: '/launches/next' })).statusCode);
    }
    const blocked = await app.inject({ method: 'GET', url: '/launches/next' });

    expect(statuses).toEqual([200, 200, 429]);
    expect(blocked.json()).toMatchObject({
      error: 'Too Many Requests',
      message: expect.stringContaining('Tente novamente'),
    });
    expect(blocked.headers['retry-after']).toBeDefined();
  });

  it('não limita a rota /health', async () => {
    const app = await setup({ RATE_LIMIT_MAX: '1' });

    await app.inject({ method: 'GET', url: '/health' });
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
  });

  it('informa o limite nos cabeçalhos', async () => {
    const app = await setup({ RATE_LIMIT_MAX: '5' });

    const response = await app.inject({ method: 'GET', url: '/launches/latest' });

    expect(response.headers['x-ratelimit-limit']).toBe('5');
    expect(response.headers['x-ratelimit-remaining']).toBe('4');
  });
});

describe('CORS', () => {
  it('libera a origem configurada', async () => {
    const app = await setup({ CORS_ORIGIN: 'http://localhost:5173' });

    const response = await app.inject({
      method: 'GET',
      url: '/launches/next',
      headers: { origin: 'http://localhost:5173' },
    });

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('não libera origens desconhecidas', async () => {
    const app = await setup({ CORS_ORIGIN: 'http://localhost:5173' });

    const response = await app.inject({
      method: 'GET',
      url: '/launches/next',
      headers: { origin: 'https://site-malicioso.com' },
    });

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('rotas desconhecidas', () => {
  it('respondem 404', async () => {
    const app = await setup();

    const response = await app.inject({ method: 'GET', url: '/nao-existe' });

    expect(response.statusCode).toBe(404);
  });
});
