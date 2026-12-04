import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

/**
 * Hooks de dados dos lançamentos. Os componentes só chamam useNextLaunch() etc.
 * e não sabem COMO os dados são buscados nem guardados.
 */

/**
 * Tamanho de página usado nas listas. É o mesmo padrão do backend (10): assim
 * /launches/next e a 1ª página de /launches/upcoming caem na mesma entrada do cache do backend.
 */
export const PAGE_SIZE = 10;

/**
 * Chaves do cache do React Query. Centralizadas para não haver erro de digitação
 * e para permitir invalidar grupos (ex.: tudo de 'launches') de uma vez.
 */
export const launchKeys = {
  all: ['launches'] as const,
  next: () => [...launchKeys.all, 'next'] as const,
  latest: () => [...launchKeys.all, 'latest'] as const,
  upcoming: (page: number, limit: number) => [...launchKeys.all, 'upcoming', { page, limit }] as const,
  past: (page: number, limit: number) => [...launchKeys.all, 'past', { page, limit }] as const,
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

export function useUpcomingLaunches(page: number, limit = PAGE_SIZE) {
  return useQuery({
    queryKey: launchKeys.upcoming(page, limit),
    queryFn: ({ signal }) => api.getUpcomingLaunches({ page, limit }, signal),
    // Ao trocar de página, mantém a página anterior na tela até a nova chegar (sem "piscar").
    placeholderData: keepPreviousData,
  });
}

export function usePastLaunches(page: number, limit = PAGE_SIZE) {
  return useQuery({
    queryKey: launchKeys.past(page, limit),
    queryFn: ({ signal }) => api.getPastLaunches({ page, limit }, signal),
    placeholderData: keepPreviousData,
  });
}
