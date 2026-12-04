import { UpstreamError } from '../../lib/errors.js';
import { type Ll2LaunchPage, ll2LaunchPageSchema } from './ll2.schemas.js';

/**
 * Cliente HTTP da Launch Library 2.
 * Responsabilidade única: montar a URL, fazer a chamada e validar a resposta.
 * Não sabe nada de cache nem do formato da nossa API.
 */

export interface PageQuery {
  limit: number;
  offset: number;
}

export interface Ll2Client {
  getUpcoming(query: PageQuery): Promise<Ll2LaunchPage>;
  getPrevious(query: PageQuery): Promise<Ll2LaunchPage>;
}

export interface Ll2ClientOptions {
  baseUrl: string;
  spacexId: number;
  timeoutMs: number;
  /** Injetável para os testes não dependerem da internet. */
  fetchFn?: typeof fetch;
}

export function createLl2Client(options: Ll2ClientOptions): Ll2Client {
  const { spacexId, timeoutMs, fetchFn = fetch } = options;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function request(path: string, params: Record<string, string | number>): Promise<Ll2LaunchPage> {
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
      // Rede fora do ar, DNS, ou timeout (AbortSignal.timeout gera um TimeoutError).
      throw new UpstreamError('Não foi possível conectar à Launch Library 2', { cause: error });
    }

    if (response.status === 429) {
      // A LL2 gratuita permite ~15 requisições/hora. 503 sinaliza ao cliente "tente mais tarde".
      throw new UpstreamError('Limite de requisições da Launch Library 2 atingido, tente novamente mais tarde', {
        statusCode: 503,
        upstreamStatus: 429,
      });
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

    const parsed = ll2LaunchPageSchema.safeParse(body);
    if (!parsed.success) {
      throw new UpstreamError('A Launch Library 2 devolveu um formato inesperado', { cause: parsed.error });
    }
    return parsed.data;
  }

  return {
    getUpcoming: ({ limit, offset }) =>
      request('/launches/upcoming/', {
        lsp__id: spacexId,
        mode: 'normal',
        ordering: 'net', // mais próximo primeiro
        // Sem isso, a LL2 inclui lançamentos das últimas 24h e um lançamento
        // em voo apareceria em "próximos" e "passados" ao mesmo tempo.
        hide_recent_previous: 'true',
        limit,
        offset,
      }),

    getPrevious: ({ limit, offset }) =>
      request('/launches/previous/', {
        lsp__id: spacexId,
        mode: 'normal',
        ordering: '-net', // mais recente primeiro
        limit,
        offset,
      }),
  };
}
