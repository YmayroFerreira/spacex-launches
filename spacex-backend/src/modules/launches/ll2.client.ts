import type { z } from 'zod';
import { NotFoundError, UpstreamError } from '../../lib/errors.js';
import { type Ll2Launch, type Ll2LaunchPage, ll2LaunchPageSchema, ll2LaunchSchema } from './ll2.schemas.js';

export interface PageQuery {
  limit: number;
  offset: number;
}

export interface Ll2Client {
  getUpcoming(query: PageQuery): Promise<Ll2LaunchPage>;
  getPrevious(query: PageQuery): Promise<Ll2LaunchPage>;
  getLaunch(id: string): Promise<Ll2Launch>;
}

export interface Ll2ClientOptions {
  baseUrl: string;
  spacexId: number;
  timeoutMs: number;
  fetchFn?: typeof fetch;
}

const NOT_FOUND_MESSAGE = 'Lançamento da SpaceX não encontrado';

export function createLl2Client(options: Ll2ClientOptions): Ll2Client {
  const { spacexId, timeoutMs, fetchFn = fetch } = options;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request<T>(path: string, params: Record<string, string | number>, schema: z.ZodType<T>): Promise<T> {
    const url = new URL(`${baseUrl}${path}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    let response: Response;
    try {
      response = await fetchFn(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'spacex-backend' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new UpstreamError('Não foi possível conectar à Launch Library 2', { cause: error });
    }

    if (response.status === 429) {
      throw new UpstreamError('Limite de requisições da Launch Library 2 atingido, tente novamente mais tarde', {
        statusCode: 503,
        upstreamStatus: 429,
      });
    }

    if (response.status === 404) {
      throw new NotFoundError(NOT_FOUND_MESSAGE);
    }

    if (!response.ok) {
      throw new UpstreamError(`A Launch Library 2 respondeu com status ${response.status}`, {
        upstreamStatus: response.status,
      });
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch (error) {
      throw new UpstreamError('A Launch Library 2 devolveu um JSON inválido', { cause: error });
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new UpstreamError('A Launch Library 2 devolveu um formato inesperado', { cause: parsed.error });
    }
    return parsed.data;
  }

  return {
    getUpcoming: ({ limit, offset }) =>
      request(
        '/launches/upcoming/',
        {
          lsp__id: spacexId,
          mode: 'normal',
          ordering: 'net',
          hide_recent_previous: 'true',
          limit,
          offset,
        },
        ll2LaunchPageSchema,
      ),

    getPrevious: ({ limit, offset }) =>
      request(
        '/launches/previous/',
        {
          lsp__id: spacexId,
          mode: 'normal',
          ordering: '-net',
          limit,
          offset,
        },
        ll2LaunchPageSchema,
      ),

    async getLaunch(id) {
      const launch = await request(`/launches/${encodeURIComponent(id)}/`, { mode: 'normal' }, ll2LaunchSchema);

      if (launch.launch_service_provider?.id !== spacexId) {
        throw new NotFoundError(NOT_FOUND_MESSAGE);
      }
      return launch;
    },
  };
}
