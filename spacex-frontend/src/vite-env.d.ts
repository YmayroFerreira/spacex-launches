/// <reference types="vite/client" />

/**
 * Tipos das variáveis de ambiente do Vite.
 * Só variáveis com prefixo VITE_ chegam ao navegador, e todas ficam PÚBLICAS no código final.
 */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_POSTHOG_KEY?: string;
  readonly VITE_POSTHOG_HOST?: string;
  readonly VITE_CONTENTSQUARE_TAG_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
