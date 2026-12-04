import { ApiError } from '../api/client';

interface QueryStatusProps {
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
}

/**
 * Mostra "carregando" ou a mensagem de erro de uma consulta.
 * Devolve null quando há dados, para o componente pai mostrar o conteúdo.
 */
export function QueryStatus({ isPending, error, onRetry }: QueryStatusProps) {
  if (isPending) {
    return <p role="status">Carregando…</p>;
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
