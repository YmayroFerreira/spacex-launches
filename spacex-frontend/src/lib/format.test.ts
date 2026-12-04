import { describe, expect, it } from 'vitest';
import { formatDayBadge, formatLaunchDate } from './format';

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

  it('mostra trimestre e semestre quando é tudo o que a LL2 sabe', () => {
    expect(formatLaunchDate('2026-12-31T00:00:00Z', 'Quarter 4', UTC)).toBe('4º trimestre de 2026');
    expect(formatLaunchDate('2027-06-30T00:00:00Z', 'Half 1', UTC)).toBe('1º semestre de 2027');
  });

  it('mostra só o ano quando a precisão é de ano', () => {
    expect(formatLaunchDate('2027-01-01T00:00:00Z', 'Year', UTC)).toBe('2027');
  });

  it('datas aproximadas não "voltam um dia" no fuso do Brasil', () => {
    // A LL2 guarda "6 de janeiro" como 06/01 00:00 UTC, que em São Paulo seria 05/01 21:00.
    const saoPaulo = 'America/Sao_Paulo';
    expect(formatLaunchDate('2027-01-06T00:00:00Z', 'Day', saoPaulo)).toBe('6 de janeiro de 2027');
    expect(formatLaunchDate('2027-01-01T00:00:00Z', 'Month', saoPaulo)).toBe('janeiro de 2027');
    expect(formatDayBadge('2027-01-06T00:00:00Z', 'Day', saoPaulo)).toEqual({ day: '06', month: 'jan' });
  });

  it('não quebra com uma data inválida', () => {
    expect(formatLaunchDate('não é data', 'Day', UTC)).toBe('Data indefinida');
  });
});

describe('formatDayBadge', () => {
  it('devolve dia e mês curtos quando a LL2 sabe o dia', () => {
    expect(formatDayBadge('2026-12-04T20:17:56Z', 'Second', UTC)).toEqual({ day: '04', month: 'dez' });
    expect(formatDayBadge('2027-03-09T00:00:00Z', 'Day', UTC)).toEqual({ day: '09', month: 'mar' });
  });

  it('devolve null quando o dia não é conhecido', () => {
    expect(formatDayBadge('2027-03-01T00:00:00Z', 'Month', UTC)).toBeNull();
    expect(formatDayBadge('não é data', 'Day', UTC)).toBeNull();
  });
});
