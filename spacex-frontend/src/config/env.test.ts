import { describe, expect, it } from 'vitest';
import { parsePositiveInt } from './env';

describe('parsePositiveInt (VITE_HOTJAR_ID)', () => {
  it('aceita um número inteiro positivo', () => {
    expect(parsePositiveInt('1234567')).toBe(1234567);
    expect(parsePositiveInt(' 42 ')).toBe(42);
  });

  it('trata vazio ou inválido como "não configurado"', () => {
    for (const value of [undefined, '', 'abc', '12abc', '0', '-5', '1.5']) {
      expect(parsePositiveInt(value)).toBeUndefined();
    }
  });
});
