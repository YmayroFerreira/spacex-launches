import { keepPreviousData, type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { Launch, PaginatedLaunches } from '../api/types';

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

export type LaunchListKind = 'upcoming' | 'past';

export function useLaunchList(kind: LaunchListKind, page: number) {
  return useQuery({
    queryKey: kind === 'upcoming' ? launchKeys.upcoming(page) : launchKeys.past(page),
    queryFn: ({ signal }) =>
      kind === 'upcoming' ? api.getUpcomingLaunches(page, signal) : api.getPastLaunches(page, signal),
    placeholderData: keepPreviousData,
  });
}

export function useLaunch(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: launchKeys.detail(id),
    queryFn: ({ signal }) => api.getLaunch(id, signal),
    initialData: () => findCachedLaunch(queryClient, id)?.launch,
    initialDataUpdatedAt: () => findCachedLaunch(queryClient, id)?.updatedAt,
  });
}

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
    if (launch && (!found || query.state.dataUpdatedAt > found.updatedAt)) {
      found = { launch, updatedAt: query.state.dataUpdatedAt };
    }
  }
  return found;
}
