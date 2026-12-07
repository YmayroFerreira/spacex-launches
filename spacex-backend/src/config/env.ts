import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3333),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  TRUST_PROXY: z.stringbool().default(false),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),

  LL2_BASE_URL: z.url().default('https://ll.thespacedevs.com/2.3.0'),
  LL2_SPACEX_ID: z.coerce.number().int().positive().default(121),
  LL2_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),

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
