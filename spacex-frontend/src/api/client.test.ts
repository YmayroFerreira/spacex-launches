import { describe, expect, it, vi } from 'vitest';
import { jsonResponse, nextLaunch, page } from '../test/fixtures';
import { ApiError, createApiClient } from './client';

function setup(fetchImpl: () => Promise<Response>) {
  const fetchFn = vi.fn<typeof fetch>(fetchImpl);
  const client = createApiClient('http://api.test', fetchFn);
  const requestedUrl = () => String(fetchFn.mock.calls[0]?.[0]);
  return { client, requestedUrl };
}

describe('createApiClient', () => {
  it('busca o próximo lançamento e devolve só o conteúdo de "data"', async () => {
    const { client, requestedUrl } = setup(async () => jsonResponse({ data: nextLaunch }));

    const launch = await client.getNextLaunch();

    expect(requestedUrl()).toBe('http://api.test/launches/next');
    expect(launch.name).toBe(nextLaunch.name);
  });

  it('envia página e limite na URL das listas', async () => {
    const { client, requestedUrl } = setup(async () => jsonResponse(page([nextLaunch])));

    const result = await client.getPastLaunches({ page: 3, limit: 5 });

    expect(requestedUrl()).toBe('http://api.test/launches/past?page=3&limit=5');
    expect(result.data).toHaveLength(1);
  });

  it('usa a mensagem de erro do backend', async () => {
    const { client } = setup(async () =>
      jsonResponse({ error: 'Service Unavailable', message: 'Limite da LL2 atingido' }, 503),
    );

    const error = await client.getNextLaunch().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, message: 'Limite da LL2 atingido' });
  });

  it('gera mensagem própria quando o erro não vem no formato da API', async () => {
    const { client } = setup(async () => new Response('<html>Bad Gateway</html>', { status: 502 }));

    await expect(client.getLatestLaunch()).rejects.toMatchObject({
      status: 502,
      message: 'A API respondeu com erro 502',
    });
  });

  it('usa status 0 quando não consegue conectar', async () => {
    const { client } = setup(async () => {
      throw new TypeError('Failed to fetch');
    });

    await expect(client.getUpcomingLaunches({ page: 1, limit: 10 })).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining('backend está rodando'),
    });
  });
});
