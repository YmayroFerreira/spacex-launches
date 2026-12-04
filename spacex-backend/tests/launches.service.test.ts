import { describe, expect, it } from 'vitest';
import { NotFoundError, UpstreamError } from '../src/lib/errors.js';
import { createLaunchesService, PAGE_SIZE } from '../src/modules/launches/launches.service.js';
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

  it('converte a página em offset, com tamanho fixo de 10', async () => {
    const { service, client } = setup();

    const result = await service.getUpcoming({ page: 3 });

    expect(client.getUpcoming).toHaveBeenCalledWith({ limit: PAGE_SIZE, offset: 20 });
    expect(result.pagination).toEqual({
      page: 3,
      limit: 10,
      total: 136,
      totalPages: 14,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it('reaproveita o cache: lista e próximo lançamento geram uma única chamada à LL2', async () => {
    const { service, client } = setup();

    await service.getUpcoming({ page: 1 });
    await service.getNext();
    await service.getUpcoming({ page: 1 });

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

    await service.getPast({ page: 1 }); // descobre que o total é 752
    const result = await service.getPast({ page: 999 });

    expect(result.data).toEqual([]);
    expect(result.pagination).toMatchObject({ total: 752, hasNextPage: false });
    expect(client.getPrevious).toHaveBeenCalledTimes(1);
  });

  it('lança NotFoundError quando não há lançamentos', async () => {
    const { service } = setup(createFakeClient({ upcoming: emptyPage() }));

    await expect(service.getNext()).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('createLaunchesService.getById', () => {
  const listedId = () => first(upcomingFixture.results).id;
  const unknownId = '00000000-0000-4000-8000-000000000000';

  it('lançamento que veio numa lista é respondido sem chamar a LL2', async () => {
    const { service, client } = setup();
    await service.getUpcoming({ page: 1 });

    const launch = await service.getById(listedId());

    expect(launch.name).toBe(first(upcomingFixture.results).name);
    expect(client.getLaunch).not.toHaveBeenCalled();
  });

  it('fora do cache, busca na LL2 uma vez e guarda', async () => {
    const { service, client } = setup();

    await service.getById(listedId());
    await service.getById(listedId());

    expect(client.getLaunch).toHaveBeenCalledTimes(1);
  });

  it('id inexistente: 404, e a repetição não gasta outra requisição da LL2 até o cache vencer', async () => {
    const { service, client, advance } = setup();

    await expect(service.getById(unknownId)).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.getById(unknownId)).rejects.toBeInstanceOf(NotFoundError);
    expect(client.getLaunch).toHaveBeenCalledTimes(1);

    advance(60_001);
    await expect(service.getById(unknownId)).rejects.toBeInstanceOf(NotFoundError);
    expect(client.getLaunch).toHaveBeenCalledTimes(2);
  });
});
