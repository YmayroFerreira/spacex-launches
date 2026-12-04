import { describe, expect, it } from 'vitest';
import { displayTimeZone, parsePrecision } from './precision';

describe('parsePrecision', () => {
  it('reconhece os nomes que a LL2 usa', () => {
    expect(parsePrecision('Minute')).toEqual({ kind: 'time' });
    expect(parsePrecision('Day')).toEqual({ kind: 'day' });
    expect(parsePrecision('Month')).toEqual({ kind: 'month' });
    expect(parsePrecision('Quarter 4')).toEqual({ kind: 'quarter', number: 4 });
    expect(parsePrecision('Half 2')).toEqual({ kind: 'half', number: 2 });
    expect(parsePrecision('Year')).toEqual({ kind: 'year' });
  });

  it('sem precisão, trata como data exata', () => {
    expect(parsePrecision(null)).toEqual({ kind: 'time' });
  });

  it('um nome desconhecido vira "só o ano", nunca um mês inventado', () => {
    expect(parsePrecision('Fiscal Year')).toEqual({ kind: 'year' });
  });
});

describe('displayTimeZone', () => {
  it('hora exata usa o fuso de quem lê; data aproximada usa UTC', () => {
    expect(displayTimeZone({ kind: 'time' }, 'America/Sao_Paulo')).toBe('America/Sao_Paulo');
    expect(displayTimeZone({ kind: 'day' }, 'America/Sao_Paulo')).toBe('UTC');
  });
});
