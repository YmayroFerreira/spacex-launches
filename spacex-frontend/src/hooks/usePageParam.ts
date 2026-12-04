import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { readPageParam } from '../lib/pagination';

/**
 * Página atual de uma lista, guardada na URL (ex.: ?proximos=2&passados=3) e não num useState.
 *
 * Por quê: ao abrir os detalhes de um lançamento e voltar, a página inicial é montada
 * de novo e um useState voltaria para a página 1. Na URL, a página sobrevive ao "voltar",
 * ao F5 e a um link copiado.
 */
export function usePageParam(name: string): [number, (page: number) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPageParam(searchParams.get(name));

  const setPage = useCallback(
    (next: number) => {
      setSearchParams(
        (current) => {
          // Copia os parâmetros atuais: mudar uma lista não pode apagar a página da outra (nem o ?ab=).
          const params = new URLSearchParams(current);
          if (next <= 1) params.delete(name);
          else params.set(name, String(next));
          return params;
        },
        // replace: trocar de página não cria uma entrada nova no histórico (o "voltar" sai da lista);
        // preventScrollReset: a tela fica onde está, em vez de pular para o topo.
        { replace: true, preventScrollReset: true },
      );
    },
    [name, setSearchParams],
  );

  return [page, setPage];
}
