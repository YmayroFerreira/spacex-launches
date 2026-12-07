/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_POSTHOG_KEY?: string;
  readonly VITE_POSTHOG_HOST?: string;
  readonly VITE_CONTENTSQUARE_TAG_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
