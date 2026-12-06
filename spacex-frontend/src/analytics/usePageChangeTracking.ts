import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { contentsquarePageview } from './contentsquare';

/**
 * Avisa as ferramentas de analytics quando a pessoa troca de página dentro do app.
 *
 * - PostHog: não precisa. Com defaults '2025-11-30' ele já registra um $pageview a cada
 *   mudança de endereço feita pelo history do navegador (que é o que o React Router usa).
 * - Contentsquare (o antigo Hotjar): precisa do aviso manual (trackPageview).
 *
 * Só o caminho (/lancamento/…) conta como página nova; trocar a página de uma lista
 * (?proximos=2) não.
 */
export function usePageChangeTracking(): void {
  const { pathname } = useLocation();
  // A primeira página a Contentsquare já registra sozinha ao carregar; só avisamos as TROCAS.
  // (Comparar com o último caminho, e não usar um "é a primeira vez?", funciona também
  // no StrictMode, que roda os efeitos duas vezes em desenvolvimento.)
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    contentsquarePageview(pathname);
  }, [pathname]);
}
