import { describe, expect, it } from 'vitest';
import { readPageParam } from './pagination';

describe('readPageParam', () => {
  it('lê números inteiros positivos', () => {
    expect(readPageParam('1')).toBe(1);
    expect(readPageParam('7')).toBe(7);
  });

  it('usa a página 1 para valores ausentes ou inválidos', () => {
    for (const value of [null, '', '0', '-2', '1.5', 'abc', '2abc', ' 3', '99999999999999999999']) {
      expect(readPageParam(value)).toBe(1);
    }
  });
});
