import { env } from '../config/env';

declare global {
  interface Window {
    _uxa?: unknown[];
  }
}

let enabled = false;

function commands(): unknown[] {
  window._uxa = window._uxa || [];
  return window._uxa;
}

export function initContentsquare(): boolean {
  const tagId = env.contentsquare.tagId;
  if (!tagId) {
    console.info('[analytics] VITE_CONTENTSQUARE_TAG_ID não configurado: Contentsquare desativado.');
    return false;
  }

  commands();
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://t.contentsquare.net/uxa/${tagId}.js`;
  document.head.appendChild(script);

  enabled = true;
  return true;
}

export function contentsquareVariable(key: string, value: string): void {
  if (!enabled) return;
  commands().push(['trackDynamicVariable', { key, value }]);
}
