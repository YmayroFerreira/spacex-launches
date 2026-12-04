import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

/**
 * Hooks de dados dos lançamentos. Os componentes só chamam useNextLaunch() etc.
 * e não sabem COMO os dados são buscados nem guardados.
 */

/**
 * Chaves do cache do React Query. Centralizadas para não haver erro de digitação
 * e para permitir invalidar grupos (ex.: tudo de 'launches') de uma vez.
 */
export const launchKeys = {
  all: ['launches'] as const,
  next: () => [...launchKeys.all, 'next'] as const,
  latest: () => [...launchKeys.all, 'latest'] as const,
  upcoming: (page: number) => [...launchKeys.all, 'upcoming', { page }] as const,
  past: (page: number) => [...launchKeys.all, 'past', { page }] as const,
};

export function useNextLaunch() {
  return useQuery({
    queryKey: launchKeys.next(),
    queryFn: ({ signal }) => api.getNextLaunch(signal),
  });
}

export function useLatestLaunch() {
  return useQuery({
    queryKey: launchKeys.latest(),
    queryFn: ({ signal }) => api.getLatestLaunch(signal),
  });
}

/** Lista paginada. O tamanho da página (10) é fixo e definido pelo backend. */
export function useUpcomingLaunches(page: number) {
  return useQuery({
    queryKey: launchKeys.upcoming(page),
    queryFn: ({ signal }) => api.getUpcomingLaunches(page, signal),
    // Ao trocar de página, mantém a página anterior na tela até a nova chegar (sem "piscar").
    placeholderData: keepPreviousData,
  });
}

export function usePastLaunches(page: number) {
  return useQuery({
    queryKey: launchKeys.past(page),
    queryFn: ({ signal }) => api.getPastLaunches(page, signal),
    placeholderData: keepPreviousData,
  });
}
