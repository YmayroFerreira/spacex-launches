import { useCallback } from 'react';
import { type To, useSearchParams } from 'react-router';
import { readPageParam } from '../lib/pagination/pagination';

/** Nome do parâmetro da página na URL: /proximos?pagina=3. */
export const PAGE_PARAM = 'pagina';

/**
 * Página atual de uma lista, guardada na URL (/proximos?pagina=3), e não num useState.
 *
 * Por quê: o endereço é a página. Quem compartilha o link, dá F5 ou usa o "voltar"
 * do navegador cai exatamente na mesma página da lista.
 *
 * Devolve a página atual e linkTo(n), o endereço da página n (usado nos links da
 * paginação). Os outros parâmetros da URL são mantidos (ex.: ?ab=test).
 */
export function usePageParam(): { page: number; linkTo: (page: number) => To } {
  const [searchParams] = useSearchParams();
  const page = readPageParam(searchParams.get(PAGE_PARAM));

  const linkTo = useCallback(
    (target: number): To => {
      const params = new URLSearchParams(searchParams);
      // Página 1 some da URL: /proximos em vez de /proximos?pagina=1.
      if (target <= 1) params.delete(PAGE_PARAM);
      else params.set(PAGE_PARAM, String(target));
      const search = params.toString();
      // Sem pathname: o React Router mantém o caminho atual e troca só a busca.
      return { search: search ? `?${search}` : '' };
    },
    [searchParams],
  );

  return { page, linkTo };
}
