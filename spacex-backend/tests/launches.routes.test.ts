import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { UpstreamError } from '../src/lib/errors.js';
import { createLaunchesService } from '../src/modules/launches/launches.service.js';
import { createFakeClient, emptyPage } from './helpers.js';

let app: FastifyInstance | undefined;

async function setup(client = createFakeClient()) {
  const launchesService = createLaunchesService({ client, cacheTtlMs: 60_000 });
  app = await buildApp(loadEnv({ NODE_ENV: 'test' }), { launchesService });
  return { app, client };
}

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('rotas /launches', () => {
  it('GET /launches/next devolve o próximo lançamento', async () => {
    const { app } = await setup();

    const response = await app.inject({ method: 'GET', url: '/launches/next' });

    expect(response.statusCode).toBe(200);
    expect(response.json().data).toMatchObject({ name: 'Falcon 9 Block 5 | NROL-132', rocket: 'Falcon 9 Block 5' });
    expect(response.headers['cache-control']).toBe('public, max-age=60');
  });

  it('GET /launches/latest devolve o último lançamento', async () => {
    const { app } = await setup();

    const response = await app.inject({ method: 'GET', url: '/launches/latest' });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.name).toBe('Falcon 9 Block 5 | CHORUS');
  });

  it('GET /launches/upcoming devolve lista paginada', async () => {
    const { app, client } = await setup();

    const response = await app.inject({ method: 'GET', url: '/launches/upcoming?page=2' });

    expect(response.statusCode).toBe(200);
    expect(response.json().pagination).toMatchObject({ page: 2, limit: 10, total: 136, totalPages: 14 });
    expect(client.getUpcoming).toHaveBeenCalledWith({ limit: 10, offset: 10 });
  });

  it('ignora ?limit: o tamanho é fixo e variar o limit não gera chamadas novas à LL2', async () => {
    const { app, client } = await setup();

    const responses = await Promise.all(
      ['/launches/upcoming?limit=1', '/launches/upcoming?limit=2', '/launches/upcoming?page=1&limit=50'].map((url) =>
        app.inject({ method: 'GET', url }),
      ),
    );
    await app.inject({ method: 'GET', url: '/launches/next' });

    for (const response of responses) {
      expect(response.statusCode).toBe(200);
      expect(response.json().pagination.limit).toBe(10);
    }
    expect(client.getUpcoming).toHaveBeenCalledTimes(1);
  });

  it('GET /launches/past usa a página 1 por padrão', async () => {
    const { app, client } = await setup();

    const response = await app.inject({ method: 'GET', url: '/launches/past' });

    expect(response.statusCode).toBe(200);
    expect(client.getPrevious).toHaveBeenCalledWith({ limit: 10, offset: 0 });
  });

  it.each([
    ['page=0', 'page'],
    ['page=-1', 'page'],
    ['page=abc', 'page'],
  ])('responde 400 para parâmetro inválido (%s)', async (query, field) => {
    const { app } = await setup();

    const response = await app.inject({ method: 'GET', url: `/launches/past?${query}` });

    expect(response.statusCode).toBe(400);
    expect(response.json().issues[0].field).toBe(field);
    expect(response.headers['cache-control']).toBeUndefined();
  });

  it('responde 503 quando a LL2 está limitando e não há cache', async () => {
    const client = createFakeClient();
    client.getUpcoming.mockRejectedValue(
      new UpstreamError('Limite atingido', { statusCode: 503, upstreamStatus: 429 }),
    );
    const { app } = await setup(client);

    const response = await app.inject({ method: 'GET', url: '/launches/next' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ error: 'Service Unavailable', message: 'Limite atingido' });
  });

  it('responde 404 quando não há próximo lançamento', async () => {
    const { app } = await setup(createFakeClient({ upcoming: emptyPage() }));

    const response = await app.inject({ method: 'GET', url: '/launches/next' });

    expect(response.statusCode).toBe(404);
  });

  it('responde 500 genérico para erros inesperados, sem vazar detalhes', async () => {
    const client = createFakeClient();
    client.getPrevious.mockRejectedValue(new Error('segredo interno'));
    const { app } = await setup(client);

    const response = await app.inject({ method: 'GET', url: '/launches/latest' });

    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('segredo interno');
  });
});

describe('GET /', () => {
  it('lista as rotas disponíveis', async () => {
    const { app } = await setup();

    const response = await app.inject({ method: 'GET', url: '/' });

    expect(response.statusCode).toBe(200);
    expect(response.json().endpoints).toHaveProperty('next', '/launches/next');
  });
});
