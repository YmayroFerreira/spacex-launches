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

/**
 * Tamanho de página FIXO, definido pelo servidor (o cliente só escolhe a página).
 *
 * Por quê: a chave do cache passa a depender só do tipo e da página. Se o cliente
 * escolhesse o tamanho, cada combinação de page+limit seria uma chave nova e uma
 * requisição nova à LL2 (que só permite 15 por hora). Com o tamanho fixo:
 * - /next e /latest reaproveitam a página 1 das listas;
 * - variar o tamanho de propósito não gasta a cota da LL2.
 */
export const PAGE_SIZE = 10;

export interface PageRequest {
  page: number;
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
      return { launches: response.results.map(toLaunch), total: response.count };
    });

    knownTotals.set(kind, total);
    return paginate(launches, total, page);
  }

  /**
   * Próximo e último são o 1º item da página 1 das listas. Como o tamanho da página
   * é fixo, essa página é a mesma que o frontend pede: uma única busca na LL2 serve aos dois.
   */
  async function getFirst(kind: Kind, notFoundMessage: string): Promise<Launch> {
    const { data } = await getPage(kind, { page: 1 });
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
