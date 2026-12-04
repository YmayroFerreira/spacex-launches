import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

describe('loadEnv', () => {
  it('aplica os valores padrão quando nada é informado', () => {
    const env = loadEnv({});

    expect(env).toMatchObject({
      PORT: 3333,
      LL2_BASE_URL: 'https://ll.thespacedevs.com/2.3.0',
      LL2_SPACEX_ID: 121,
      CACHE_TTL_SECONDS: 600,
      TRUST_PROXY: false,
    });
  });

  it('converte textos do .env para números e booleanos', () => {
    const env = loadEnv({ PORT: '8080', TRUST_PROXY: 'true', CACHE_TTL_SECONDS: '0' });

    expect(env.PORT).toBe(8080);
    expect(env.TRUST_PROXY).toBe(true);
    expect(env.CACHE_TTL_SECONDS).toBe(0);
  });

  it('entende "false" como falso (z.coerce.boolean() erraria aqui)', () => {
    expect(loadEnv({ TRUST_PROXY: 'false' }).TRUST_PROXY).toBe(false);
  });

  it('falha logo na inicialização com valores inválidos', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(/PORT/);
    expect(() => loadEnv({ LL2_BASE_URL: 'não é url' })).toThrow(/LL2_BASE_URL/);
  });
});
