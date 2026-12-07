import { NotFoundError } from '../../lib/errors.js';
import { TtlCache } from '../../lib/ttl-cache.js';
import { toLaunch } from './launches.mapper.js';
import type { Launch, PaginatedLaunches } from './launches.types.js';
import type { Ll2Client } from './ll2.client.js';

export const PAGE_SIZE = 10;

export interface PageRequest {
  page: number;
}

export interface LaunchesService {
  getNext(): Promise<Launch>;
  getLatest(): Promise<Launch>;
  getUpcoming(request: PageRequest): Promise<PaginatedLaunches>;
  getPast(request: PageRequest): Promise<PaginatedLaunches>;
  getById(id: string): Promise<Launch>;
}

interface Logger {
  info(object: object, message: string): void;
  warn(object: object, message: string): void;
}

export interface LaunchesServiceOptions {
  client: Ll2Client;
  cacheTtlMs: number;
  logger?: Logger;
  now?: () => number;
}

type Kind = 'upcoming' | 'previous';

interface CachedPage {
  launches: Launch[];
  total: number;
}

export function createLaunchesService(options: LaunchesServiceOptions): LaunchesService {
  const { client, logger } = options;

  const cache = new TtlCache<CachedPage>({
    ttlMs: options.cacheTtlMs,
    maxEntries: 200,
    ...(options.now && { now: options.now }),
    onStaleServed: (key, error) =>
      logger?.warn({ key, err: error }, 'LL2 indisponível; servindo dado vencido do cache'),
  });

  const launchCache = new TtlCache<Launch>({
    ttlMs: options.cacheTtlMs,
    maxEntries: 1000,
    ...(options.now && { now: options.now }),
    onStaleServed: (key, error) =>
      logger?.warn({ key, err: error }, 'LL2 indisponível; servindo lançamento vencido do cache'),
  });

  const missingIds = new Map<string, number>();
  const now = options.now ?? Date.now;

  const knownTotals = new Map<Kind, number>();

  async function getPage(kind: Kind, { page }: PageRequest): Promise<PaginatedLaunches> {
    const knownTotal = knownTotals.get(kind);
    if (knownTotal !== undefined && page > 1 && (page - 1) * PAGE_SIZE >= knownTotal) {
      return paginate([], knownTotal, page);
    }

    const offset = (page - 1) * PAGE_SIZE;
    const key = `${kind}:page=${page}`;

    const { launches, total } = await cache.getOrLoad(key, async () => {
      logger?.info({ kind, page, offset }, 'Cache vazio ou vencido; buscando na Launch Library 2');
      const query = { limit: PAGE_SIZE, offset };
      const response = kind === 'upcoming' ? await client.getUpcoming(query) : await client.getPrevious(query);
      const launches = response.results.map(toLaunch);
      for (const launch of launches) launchCache.set(launch.id, launch);
      return { launches, total: response.count };
    });

    knownTotals.set(kind, total);
    return paginate(launches, total, page);
  }

  async function getFirst(kind: Kind, notFoundMessage: string): Promise<Launch> {
    const { data } = await getPage(kind, { page: 1 });
    const first = data[0];
    if (!first) {
      throw new NotFoundError(notFoundMessage);
    }
    return first;
  }

  async function getById(id: string): Promise<Launch> {
    const missingUntil = missingIds.get(id);
    if (missingUntil !== undefined && missingUntil > now()) {
      throw new NotFoundError('Lançamento da SpaceX não encontrado');
    }

    try {
      return await launchCache.getOrLoad(id, async () => {
        logger?.info({ id }, 'Lançamento fora do cache; buscando na Launch Library 2');
        return toLaunch(await client.getLaunch(id));
      });
    } catch (error) {
      if (error instanceof NotFoundError) {
        missingIds.set(id, now() + options.cacheTtlMs);
        if (missingIds.size > 1000) {
          const oldest = missingIds.keys().next().value;
          if (oldest !== undefined) missingIds.delete(oldest);
        }
      }
      throw error;
    }
  }

  return {
    getNext: () => getFirst('upcoming', 'Nenhum lançamento futuro da SpaceX encontrado'),
    getLatest: () => getFirst('previous', 'Nenhum lançamento passado da SpaceX encontrado'),
    getUpcoming: (request) => getPage('upcoming', request),
    getPast: (request) => getPage('previous', request),
    getById,
  };
}

function paginate(data: Launch[], total: number, page: number): PaginatedLaunches {
  const totalPages = Math.ceil(total / PAGE_SIZE);
  return {
    data,
    pagination: {
      page,
      limit: PAGE_SIZE,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
