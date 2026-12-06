import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';

/** Configuração padrão do React Query para toda a aplicação. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Por 60s o dado é considerado fresco e não é buscado de novo
        // (o mesmo tempo do Cache-Control que o backend manda).
        staleTime: 60_000,
        // Dados de lançamentos mudam devagar; não precisa recarregar ao voltar para a aba.
        refetchOnWindowFocus: false,
        // Erros 4xx (ex.: 400, 404, 429) não melhoram tentando de novo; 5xx e falhas de rede, sim (até 2 vezes).
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return failureCount < 2;
        },
      },
    },
  });
}
