/**
 * Configuração lida das variáveis de ambiente do Vite.
 *
 * ATENÇÃO: no Vite, as variáveis VITE_* são embutidas no código no momento do build
 * e qualquer pessoa pode vê-las no navegador. Aqui só entram valores públicos.
 */

function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export const env = {
  /** Endereço do spacex-backend. */
  apiUrl: withoutTrailingSlash(import.meta.env.VITE_API_URL || 'http://localhost:3333'),

  posthog: {
    /** Chave pública do projeto no PostHog. Sem ela, o PostHog fica desligado. */
    key: import.meta.env.VITE_POSTHOG_KEY || undefined,
    host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
  },

  contentsquare: {
    /** ID da tag da Contentsquare (o antigo Hotjar). Ausente ou inválido → desligado. */
    tagId: parseTagId(import.meta.env.VITE_CONTENTSQUARE_TAG_ID),
  },
} as const;

/**
 * " 90d53f69593a0 " → "90d53f69593a0"; vazio ou com outros caracteres → undefined.
 * Só letras e números: o ID vai dentro da URL do script, então nada de "/", "?" ou espaços.
 */
export function parseTagId(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && /^[a-z0-9]+$/i.test(trimmed) ? trimmed : undefined;
}
