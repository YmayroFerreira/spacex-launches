import { describe, expect, it } from 'vitest';
import { formatLaunchDate } from './format';

// Fuso fixo para o teste dar o mesmo resultado em qualquer máquina.
const UTC = 'UTC';

describe('formatLaunchDate', () => {
  it('mostra data e hora quando a precisão é de minuto ou segundo', () => {
    expect(formatLaunchDate('2026-12-04T20:17:56Z', 'Second', UTC)).toBe('4 de dezembro de 2026 às 20:17');
  });

  it('mostra só a data quando a precisão é de dia', () => {
    expect(formatLaunchDate('2026-12-04T00:00:00Z', 'Day', UTC)).toBe('4 de dezembro de 2026');
  });

  it('mostra só mês e ano quando a precisão é de mês', () => {
    expect(formatLaunchDate('2027-03-01T00:00:00Z', 'Month', UTC)).toBe('março de 2027');
  });

  it('mostra só o ano para precisões maiores', () => {
    expect(formatLaunchDate('2027-01-01T00:00:00Z', 'Year', UTC)).toBe('2027');
  });

  it('não quebra com uma data inválida', () => {
    expect(formatLaunchDate('não é data', 'Day', UTC)).toBe('Data indefinida');
  });
});
