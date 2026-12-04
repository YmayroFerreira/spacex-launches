import { z } from 'zod';

/**
 * Variáveis de ambiente validadas na inicialização.
 * Se algo estiver errado, a aplicação falha cedo com uma mensagem clara,
 * em vez de quebrar mais tarde em tempo de execução.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3333),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // Origens permitidas no CORS, separadas por vírgula (ex.: http://localhost:5173).
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  // "true" quando a API roda atrás de um proxy (Render, Railway...), para enxergar o IP real do cliente.
  // z.stringbool() entende "true"/"false"; z.coerce.boolean() trataria o texto "false" como verdadeiro.
  TRUST_PROXY: z.stringbool().default(false),

  // Limite de requisições por IP na NOSSA API, contra excesso de tráfego de um mesmo cliente.
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),

  // Launch Library 2
  LL2_BASE_URL: z.url().default('https://ll.thespacedevs.com/2.3.0'),
  LL2_SPACEX_ID: z.coerce.number().int().positive().default(121),
  LL2_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),

  // Tempo de vida do cache, em segundos. A LL2 gratuita permite ~15 req/h.
  CACHE_TTL_SECONDS: z.coerce.number().int().nonnegative().default(600),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
