import { describe, expect, it } from 'vitest';
import { parsePageInput, readPageParam } from './pagination';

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

describe('parsePageInput', () => {
  it('aceita uma página dentro do intervalo (espaços em volta não atrapalham)', () => {
    expect(parsePageInput('12', 14)).toBe(12);
    expect(parsePageInput(' 3 ', 14)).toBe(3);
  });

  it('fora do intervalo, vai para a ponta mais próxima', () => {
    expect(parsePageInput('0', 14)).toBe(1);
    expect(parsePageInput('999', 14)).toBe(14);
  });

  it('vazio ou não numérico: null (não navega)', () => {
    for (const value of ['', '   ', 'abc', '-3', '2.5', '1e3']) {
      expect(parsePageInput(value, 14)).toBeNull();
    }
  });
});
