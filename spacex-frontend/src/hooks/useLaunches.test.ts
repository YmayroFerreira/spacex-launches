import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { latestLaunch, nextLaunch, page } from '../test/fixtures';
import { findCachedLaunch, launchKeys } from './useLaunches';

describe('findCachedLaunch', () => {
  it('acha o lançamento dentro de uma lista paginada ou de uma consulta de um lançamento só', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(launchKeys.upcoming(1), page([nextLaunch]));
    queryClient.setQueryData(launchKeys.latest(), latestLaunch);

    expect(findCachedLaunch(queryClient, 'next-1')?.launch).toBe(nextLaunch);
    expect(findCachedLaunch(queryClient, 'latest-1')?.launch).toBe(latestLaunch);
    expect(findCachedLaunch(queryClient, 'outro')).toBeUndefined();
  });

  it('fica com a cópia mais recente quando o lançamento aparece em mais de um lugar', () => {
    const queryClient = new QueryClient();
    const older = { ...nextLaunch, name: 'versão antiga' };
    const newer = { ...nextLaunch, name: 'versão nova' };
    queryClient.setQueryData(launchKeys.upcoming(1), page([older]), { updatedAt: 1_000 });
    queryClient.setQueryData(launchKeys.next(), newer, { updatedAt: 2_000 });

    expect(findCachedLaunch(queryClient, 'next-1')).toEqual({ launch: newer, updatedAt: 2_000 });
  });
});
