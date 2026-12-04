import { describe, expect, it, vi } from 'vitest';
import { TtlCache } from '../src/lib/ttl-cache.js';

function createClock(start = 0) {
  let current = start;
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms;
    },
  };
}

describe('TtlCache', () => {
  it('devolve o valor do cache enquanto ele está fresco', async () => {
    const clock = createClock();
    const cache = new TtlCache<string>({ ttlMs: 1000, now: clock.now });
    const loader = vi.fn(async () => 'valor');

    await cache.getOrLoad('chave', loader);
    clock.advance(999);
    const result = await cache.getOrLoad('chave', loader);

    expect(result).toBe('valor');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('busca de novo depois que o TTL vence', async () => {
    const clock = createClock();
    const cache = new TtlCache<number>({ ttlMs: 1000, now: clock.now });
    let calls = 0;
    const loader = vi.fn(async () => ++calls);

    await cache.getOrLoad('chave', loader);
    clock.advance(1000);
    const result = await cache.getOrLoad('chave', loader);

    expect(result).toBe(2);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('faz uma única busca para chamadas simultâneas da mesma chave', async () => {
    const cache = new TtlCache<string>({ ttlMs: 1000 });
    const loader = vi.fn(async () => 'valor');

    const results = await Promise.all([
      cache.getOrLoad('chave', loader),
      cache.getOrLoad('chave', loader),
      cache.getOrLoad('chave', loader),
    ]);

    expect(results).toEqual(['valor', 'valor', 'valor']);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('devolve o valor vencido quando a fonte falha (stale-if-error)', async () => {
    const clock = createClock();
    const onStaleServed = vi.fn();
    const cache = new TtlCache<string>({ ttlMs: 1000, now: clock.now, onStaleServed });
    const failure = new Error('LL2 fora do ar');

    await cache.getOrLoad('chave', async () => 'antigo');
    clock.advance(5000);
    const result = await cache.getOrLoad('chave', async () => {
      throw failure;
    });

    expect(result).toBe('antigo');
    expect(onStaleServed).toHaveBeenCalledWith('chave', failure);
  });

  it('propaga o erro quando não há valor guardado', async () => {
    const cache = new TtlCache<string>({ ttlMs: 1000 });

    await expect(
      cache.getOrLoad('chave', async () => {
        throw new Error('falhou');
      }),
    ).rejects.toThrow('falhou');
  });

  it('tenta de novo na chamada seguinte depois de uma falha', async () => {
    const cache = new TtlCache<string>({ ttlMs: 1000 });
    const loader = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('falhou'))
      .mockResolvedValueOnce('ok');

    await expect(cache.getOrLoad('chave', loader)).rejects.toThrow('falhou');
    await expect(cache.getOrLoad('chave', loader)).resolves.toBe('ok');
  });

  it('descarta a chave mais antiga ao passar do limite de entradas', async () => {
    const cache = new TtlCache<string>({ ttlMs: 1000, maxEntries: 2 });
    const loaderA = vi.fn(async () => 'a');

    await cache.getOrLoad('a', loaderA);
    await cache.getOrLoad('b', async () => 'b');
    await cache.getOrLoad('c', async () => 'c');
    await cache.getOrLoad('a', loaderA);

    expect(cache.size).toBe(2);
    expect(loaderA).toHaveBeenCalledTimes(2); // "a" foi descartada e buscada de novo
  });
});
