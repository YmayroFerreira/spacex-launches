import { env } from '../config/env';
import type { ApiErrorBody, Launch, PaginatedLaunches } from './types';

/**
 * Cliente HTTP do spacex-backend.
 * Responsabilidade única: montar a URL, chamar a API e transformar erros em ApiError.
 * Os componentes nunca usam fetch diretamente: passam pelos hooks, que usam este cliente.
 */

/** Erro de uma chamada à API. `status` 0 = não chegou a ter resposta (rede/servidor fora do ar). */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
  }
}

function isApiErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && typeof (body as ApiErrorBody).message === 'string';
}

export function createApiClient(baseUrl: string, fetchFn: typeof fetch = (...args) => fetch(...args)) {
  async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, { headers: { Accept: 'application/json' }, signal });
    } catch (error) {
      // Cancelamento pedido pelo React Query (ex.: o usuário trocou de página): repassa como está.
      if (signal?.aborted) throw error;
      throw new ApiError('Não foi possível conectar à API. Verifique se o backend está rodando.', 0, { cause: error });
    }

    const body: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      const message = isApiErrorBody(body) ? body.message : `A API respondeu com erro ${response.status}`;
      throw new ApiError(message, response.status);
    }

    // Confiamos no formato: a API é nossa e já valida os dados da LL2 com Zod.
    return body as T;
  }

  return {
    getNextLaunch: (signal?: AbortSignal) =>
      request<{ data: Launch }>('/launches/next', signal).then((response) => response.data),

    getLatestLaunch: (signal?: AbortSignal) =>
      request<{ data: Launch }>('/launches/latest', signal).then((response) => response.data),

    // O tamanho da página é definido pelo backend; o frontend só escolhe qual página quer.
    getUpcomingLaunches: (page: number, signal?: AbortSignal) =>
      request<PaginatedLaunches>(`/launches/upcoming?page=${page}`, signal),

    getPastLaunches: (page: number, signal?: AbortSignal) =>
      request<PaginatedLaunches>(`/launches/past?page=${page}`, signal),

    // encodeURIComponent: o id vai dentro do caminho da URL.
    getLaunch: (id: string, signal?: AbortSignal) =>
      request<{ data: Launch }>(`/launches/${encodeURIComponent(id)}`, signal).then((response) => response.data),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** Instância usada pela aplicação, apontando para VITE_API_URL. */
export const api = createApiClient(env.apiUrl);
