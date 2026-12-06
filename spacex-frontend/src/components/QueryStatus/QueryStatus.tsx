import type { ReactNode } from 'react';
import { ApiError } from '../../api/client';
import { LoadingState } from '../LoadingState/LoadingState';

interface QueryStatusProps {
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
  /** O que mostrar enquanto carrega (ex.: um esqueleto da lista). Padrão: indicador + "Carregando…". */
  loading?: ReactNode;
}

/**
 * Mostra o carregamento ou a mensagem de erro de uma consulta.
 * Devolve null quando há dados, para o componente pai mostrar o conteúdo.
 */
export function QueryStatus({ isPending, error, onRetry, loading }: QueryStatusProps) {
  if (isPending) {
    return loading ?? <LoadingState />;
  }

  if (error) {
    const message = error instanceof ApiError ? error.message : 'Algo deu errado.';
    return (
      <div role="alert">
        <p>{message}</p>
        <button type="button" onClick={onRetry}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return null;
}
