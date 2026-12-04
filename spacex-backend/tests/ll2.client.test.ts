import { describe, expect, it, vi } from 'vitest';
import { NotFoundError, UpstreamError } from '../src/lib/errors.js';
import { createLl2Client } from '../src/modules/launches/ll2.client.js';
import { loadFixture } from './helpers.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function setup(fetchImpl: () => Promise<Response>) {
  // fetch falso: devolve a resposta que o teste quiser, sem acessar a internet.
  const fetchFn = vi.fn<typeof fetch>(fetchImpl);
  const client = createLl2Client({
    baseUrl: 'https://ll.example.com/2.3.0/', // a barra final é removida pelo client
    spacexId: 121,
    timeoutMs: 1000,
    fetchFn,
  });
  const requestedUrl = () => new URL(String(fetchFn.mock.calls[0]?.[0]));
  return { client, fetchFn, requestedUrl };
}

describe('createLl2Client', () => {
  it('busca os próximos lançamentos da SpaceX com os filtros corretos', async () => {
    const { client, requestedUrl } = setup(async () => jsonResponse(loadFixture('ll2-upcoming.json')));

    const page = await client.getUpcoming({ limit: 10, offset: 20 });

    const url = requestedUrl();
    expect(url.origin + url.pathname).toBe('https://ll.example.com/2.3.0/launches/upcoming/');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lsp__id: '121',
      mode: 'normal',
      ordering: 'net',
      hide_recent_previous: 'true',
      limit: '10',
      offset: '20',
    });
    expect(page.count).toBe(136);
    expect(page.results).toHaveLength(2);
  });

  it('busca os lançamentos passados do mais recente para o mais antigo', async () => {
    const { client, requestedUrl } = setup(async () => jsonResponse(loadFixture('ll2-previous.json')));

    await client.getPrevious({ limit: 5, offset: 0 });

    const url = requestedUrl();
    expect(url.pathname).toBe('/2.3.0/launches/previous/');
    expect(url.searchParams.get('ordering')).toBe('-net');
    expect(url.searchParams.has('hide_recent_previous')).toBe(false);
  });

  it('converte o 429 da LL2 em UpstreamError com status 503', async () => {
    const { client } = setup(async () => jsonResponse({ detail: 'Request was throttled.' }, 429));

    const error = await client.getUpcoming({ limit: 10, offset: 0 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(UpstreamError);
    expect(error).toMatchObject({ statusCode: 503, upstreamStatus: 429 });
  });

  it('converte outros erros HTTP da LL2 em 502', async () => {
    const { client } = setup(async () => jsonResponse({}, 500));

    await expect(client.getUpcoming({ limit: 10, offset: 0 })).rejects.toMatchObject({
      statusCode: 502,
      upstreamStatus: 500,
    });
  });

  it('rejeita respostas fora do formato esperado', async () => {
    const { client } = setup(async () => jsonResponse({ results: 'isto não é uma lista' }));

    await expect(client.getUpcoming({ limit: 10, offset: 0 })).rejects.toMatchObject({
      statusCode: 502,
      message: 'A Launch Library 2 devolveu um formato inesperado',
    });
  });

  it('converte falhas de rede e timeout em 502', async () => {
    const { client } = setup(async () => {
      throw new TypeError('fetch failed');
    });

    await expect(client.getPrevious({ limit: 10, offset: 0 })).rejects.toMatchObject({
      statusCode: 502,
      message: 'Não foi possível conectar à Launch Library 2',
    });
  });
});

describe('createLl2Client.getLaunch', () => {
  const spacexLaunch = () => (loadFixture('ll2-upcoming.json') as { results: unknown[] }).results[0];

  it('busca um lançamento pelo id, no modo normal', async () => {
    const { client, requestedUrl } = setup(async () => jsonResponse(spacexLaunch()));

    const launch = await client.getLaunch('5591cfa3-6336-41ab-a37a-7c57aa28ab5f');

    const url = requestedUrl();
    expect(url.pathname).toBe('/2.3.0/launches/5591cfa3-6336-41ab-a37a-7c57aa28ab5f/');
    expect(Object.fromEntries(url.searchParams)).toEqual({ mode: 'normal' });
    expect(launch.name).toBe('Falcon 9 Block 5 | NROL-132');
  });

  it('404 da LL2 vira NotFoundError', async () => {
    const { client } = setup(async () => jsonResponse({ detail: 'Not found.' }, 404));
    await expect(client.getLaunch('00000000-0000-4000-8000-000000000000')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('lançamento de outra empresa vira NotFoundError (a busca por id não filtra pela SpaceX)', async () => {
    const other = { ...(spacexLaunch() as object), launch_service_provider: { id: 999 } };
    const { client } = setup(async () => jsonResponse(other));
    await expect(client.getLaunch('5591cfa3-6336-41ab-a37a-7c57aa28ab5f')).rejects.toBeInstanceOf(NotFoundError);
  });
});
