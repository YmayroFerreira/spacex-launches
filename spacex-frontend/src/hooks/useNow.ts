import { useEffect, useState } from 'react';

/**
 * Devolve o horário atual (ms) e o atualiza a cada `intervalMs`.
 * Usado pela contagem regressiva; o setInterval é limpo quando o componente sai da tela.
 */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
