import { keepPreviousData, type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Launch, PaginatedLaunches } from '../api/types';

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
  detail: (id: string) => [...launchKeys.all, 'detail', id] as const,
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

/** As duas listas paginadas do app. */
export type LaunchListKind = 'upcoming' | 'past';

/**
 * Uma página de uma das listas. O tamanho da página (10) é fixo e definido pelo backend.
 *
 * Um hook só para as duas listas (em vez de um para cada): a página de lista é a mesma
 * para próximos e passados, e chamar hooks diferentes conforme uma prop quebraria a
 * regra de que os hooks são sempre os mesmos, na mesma ordem.
 */
export function useLaunchList(kind: LaunchListKind, page: number) {
  return useQuery({
    queryKey: kind === 'upcoming' ? launchKeys.upcoming(page) : launchKeys.past(page),
    queryFn: ({ signal }) =>
      kind === 'upcoming' ? api.getUpcomingLaunches(page, signal) : api.getPastLaunches(page, signal),
    // Ao trocar de página, mantém a página anterior na tela até a nova chegar (sem "piscar").
    placeholderData: keepPreviousData,
  });
}

/**
 * Um lançamento pelo id (página de detalhes).
 *
 * Quem chega pela página inicial já tem esse lançamento no cache, dentro de alguma
 * lista: initialData o usa, e a página abre na hora, sem esperar a API. Quem chega
 * por um link direto não tem nada no cache e o lançamento é buscado em /launches/:id.
 */
export function useLaunch(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: launchKeys.detail(id),
    queryFn: ({ signal }) => api.getLaunch(id, signal),
    initialData: () => findCachedLaunch(queryClient, id)?.launch,
    // A "idade" do dado é a da lista de onde ele veio: se ela já estiver velha
    // (staleTime), o React Query busca a versão nova em segundo plano.
    initialDataUpdatedAt: () => findCachedLaunch(queryClient, id)?.updatedAt,
  });
}

/** Procura o lançamento em tudo o que já foi carregado (próximo, último e as páginas das listas). */
export function findCachedLaunch(
  queryClient: QueryClient,
  id: string,
): { launch: Launch; updatedAt: number } | undefined {
  let found: { launch: Launch; updatedAt: number } | undefined;

  for (const query of queryClient.getQueryCache().findAll({ queryKey: launchKeys.all })) {
    const data = query.state.data as Launch | PaginatedLaunches | undefined;
    if (!data) continue;

    const launches = 'pagination' in data ? data.data : [data];
    const launch = launches.find((item) => item.id === id);
    // O mesmo lançamento pode estar em mais de uma lista: fica a cópia mais recente.
    if (launch && (!found || query.state.dataUpdatedAt > found.updatedAt)) {
      found = { launch, updatedAt: query.state.dataUpdatedAt };
    }
  }
  return found;
}
