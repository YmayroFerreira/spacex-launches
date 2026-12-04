import { describe, expect, it } from 'vitest';
import { NotFoundError, UpstreamError } from '../src/lib/errors.js';
import { createLaunchesService } from '../src/modules/launches/launches.service.js';
import { createFakeClient, emptyPage, first, previousFixture, upcomingFixture } from './helpers.js';

function setup(client = createFakeClient()) {
  let now = 0;
  const service = createLaunchesService({ client, cacheTtlMs: 60_000, now: () => now });
  return { service, client, advance: (ms: number) => (now += ms) };
}

describe('createLaunchesService', () => {
  it('próximo lançamento = primeiro item dos próximos', async () => {
    const { service } = setup();

    const launch = await service.getNext();

    expect(launch.name).toBe(first(upcomingFixture.results).name);
  });

  it('último lançamento = primeiro item dos passados', async () => {
    const { service } = setup();

    const launch = await service.getLatest();

    expect(launch.name).toBe(first(previousFixture.results).name);
  });

  it('converte página e limite em offset para a LL2', async () => {
    const { service, client } = setup();

    const result = await service.getUpcoming({ page: 3, limit: 5 });

    expect(client.getUpcoming).toHaveBeenCalledWith({ limit: 5, offset: 10 });
    expect(result.pagination).toEqual({
      page: 3,
      limit: 5,
      total: 136,
      totalPages: 28,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it('reaproveita o cache: lista e próximo lançamento geram uma única chamada à LL2', async () => {
    const { service, client } = setup();

    await service.getUpcoming({ page: 1, limit: 10 });
    await service.getNext();
    await service.getUpcoming({ page: 1, limit: 10 });

    expect(client.getUpcoming).toHaveBeenCalledTimes(1);
  });

  it('busca de novo na LL2 depois que o cache vence', async () => {
    const { service, client, advance } = setup();

    await service.getLatest();
    advance(60_000);
    await service.getLatest();

    expect(client.getPrevious).toHaveBeenCalledTimes(2);
  });

  it('serve o dado vencido se a LL2 falhar depois', async () => {
    const { service, client, advance } = setup();

    const first = await service.getLatest();
    advance(60_000);
    client.getPrevious.mockRejectedValueOnce(new UpstreamError('limite', { statusCode: 503 }));
    const second = await service.getLatest();

    expect(second).toEqual(first);
  });

  it('responde página além do fim sem chamar a LL2', async () => {
    const { service, client } = setup();

    await service.getPast({ page: 1, limit: 10 }); // descobre que o total é 752
    const result = await service.getPast({ page: 999, limit: 10 });

    expect(result.data).toEqual([]);
    expect(result.pagination).toMatchObject({ total: 752, hasNextPage: false });
    expect(client.getPrevious).toHaveBeenCalledTimes(1);
  });

  it('lança NotFoundError quando não há lançamentos', async () => {
    const { service } = setup(createFakeClient({ upcoming: emptyPage() }));

    await expect(service.getNext()).rejects.toBeInstanceOf(NotFoundError);
  });
});
