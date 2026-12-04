import { NotFoundError } from '../../lib/errors.js';
import { TtlCache } from '../../lib/ttl-cache.js';
import { toLaunch } from './launches.mapper.js';
import type { Launch, PaginatedLaunches } from './launches.types.js';
import type { Ll2Client } from './ll2.client.js';

/**
 * Regras de negócio dos lançamentos: cache, paginação, próximo e último.
 * Recebe o client por parâmetro (injeção de dependência), então os testes
 * podem passar um client falso e nunca chamar a LL2 de verdade.
 */

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;

export interface PageRequest {
  page: number;
  limit: number;
}

export interface LaunchesService {
  getNext(): Promise<Launch>;
  getLatest(): Promise<Launch>;
  getUpcoming(request: PageRequest): Promise<PaginatedLaunches>;
  getPast(request: PageRequest): Promise<PaginatedLaunches>;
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

/** O que guardamos no cache: a página já convertida e o total de itens na LL2. */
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

  // Último total conhecido de cada lista. Permite responder "página além do fim"
  // sem gastar uma requisição da LL2.
  const knownTotals = new Map<Kind, number>();

  async function getPage(kind: Kind, { page, limit }: PageRequest): Promise<PaginatedLaunches> {
    const knownTotal = knownTotals.get(kind);
    if (knownTotal !== undefined && page > 1 && (page - 1) * limit >= knownTotal) {
      return paginate([], knownTotal, page, limit);
    }

    const offset = (page - 1) * limit;
    const key = `${kind}:limit=${limit}:offset=${offset}`;

    const { launches, total } = await cache.getOrLoad(key, async () => {
      logger?.info({ kind, limit, offset }, 'Cache vazio ou vencido; buscando na Launch Library 2');
      const query = { limit, offset };
      const response = kind === 'upcoming' ? await client.getUpcoming(query) : await client.getPrevious(query);
      return { launches: response.results.map(toLaunch), total: response.count };
    });

    knownTotals.set(kind, total);
    return paginate(launches, total, page, limit);
  }

  /**
   * Próximo e último reaproveitam a primeira página padrão das listas,
   * que provavelmente já está no cache porque o frontend também a pede.
   */
  async function getFirst(kind: Kind, notFoundMessage: string): Promise<Launch> {
    const { data } = await getPage(kind, { page: 1, limit: DEFAULT_PAGE_SIZE });
    const first = data[0];
    if (!first) {
      throw new NotFoundError(notFoundMessage);
    }
    return first;
  }

  return {
    getNext: () => getFirst('upcoming', 'Nenhum lançamento futuro da SpaceX encontrado'),
    getLatest: () => getFirst('previous', 'Nenhum lançamento passado da SpaceX encontrado'),
    getUpcoming: (request) => getPage('upcoming', request),
    getPast: (request) => getPage('previous', request),
  };
}

function paginate(data: Launch[], total: number, page: number, limit: number): PaginatedLaunches {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}
