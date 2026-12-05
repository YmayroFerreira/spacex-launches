import { useEffect, useState } from 'react';

/**
 * Vira true depois de `ms` milissegundos com o componente na tela.
 * Serve para mostrar algo só se a espera demorar (ex.: o aviso de "servidor acordando"),
 * e para não piscar um indicador em carregamentos rápidos.
 */
export function useDelay(ms: number): boolean {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms);
    // Limpeza: se o componente sair da tela antes, o timer não dispara.
    return () => clearTimeout(timer);
  }, [ms]);

  return done;
}
