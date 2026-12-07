function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export const env = {
  apiUrl: withoutTrailingSlash(import.meta.env.VITE_API_URL || 'http://localhost:3333'),

  posthog: {
    key: import.meta.env.VITE_POSTHOG_KEY || undefined,
    host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
  },

  contentsquare: {
    tagId: parseTagId(import.meta.env.VITE_CONTENTSQUARE_TAG_ID),
  },
} as const;

export function parseTagId(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && /^[a-z0-9]+$/i.test(trimmed) ? trimmed : undefined;
}
