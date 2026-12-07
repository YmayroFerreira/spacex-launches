import { useCallback } from 'react';
import { type To, useSearchParams } from 'react-router';
import { readPageParam } from '../lib/pagination/pagination';

export const PAGE_PARAM = 'pagina';

export function usePageParam(): { page: number; linkTo: (page: number) => To } {
  const [searchParams] = useSearchParams();
  const page = readPageParam(searchParams.get(PAGE_PARAM));

  const linkTo = useCallback(
    (target: number): To => {
      const params = new URLSearchParams(searchParams);
      if (target <= 1) params.delete(PAGE_PARAM);
      else params.set(PAGE_PARAM, String(target));
      const search = params.toString();
      return { search: search ? `?${search}` : '' };
    },
    [searchParams],
  );

  return { page, linkTo };
}
