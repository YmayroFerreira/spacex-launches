import { useEffect } from 'react';

export const APP_TITLE = 'Lançamentos da SpaceX';

/**
 * Título da aba do navegador. Numa SPA o index.html é um só, então cada página
 * precisa trocar o título sozinha (aparece na aba, no histórico e nos favoritos).
 */
export function useDocumentTitle(pageTitle?: string): void {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${APP_TITLE}` : APP_TITLE;
  }, [pageTitle]);
}
