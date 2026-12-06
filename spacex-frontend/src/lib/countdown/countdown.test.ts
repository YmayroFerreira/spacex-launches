import { describe, expect, it } from 'vitest';
import { describeCountdown, getCountdown, hasPreciseTime } from './countdown';

const LAUNCH = '2026-12-04T20:00:00Z';
const at = (iso: string) => new Date(iso).getTime();

describe('getCountdown', () => {
  it('separa o tempo restante em dias, horas, minutos e segundos', () => {
    expect(getCountdown(LAUNCH, at('2026-12-02T15:47:51Z'))).toEqual({
      sign: '-',
      days: 2,
      hours: 4,
      minutes: 12,
      seconds: 9,
    });
  });

  it('vira "+" depois da hora prevista', () => {
    expect(getCountdown(LAUNCH, at('2026-12-04T20:05:00Z'))).toMatchObject({ sign: '+', minutes: 5, seconds: 0 });
  });

  it('não pula um segundo por causa dos milissegundos', () => {
    // faltam 9,999 s: mostra 9, e não 10
    expect(getCountdown(LAUNCH, at('2026-12-04T19:59:50.001Z')).seconds).toBe(9);
  });
});

describe('describeCountdown', () => {
  it('descreve em texto corrido, com singular e plural', () => {
    expect(describeCountdown(getCountdown(LAUNCH, at('2026-12-02T15:47:51Z')))).toBe(
      'Tempo até a decolagem: 2 dias, 4 horas, 12 minutos e 9 segundos',
    );
    expect(describeCountdown(getCountdown(LAUNCH, at('2026-12-04T18:58:59Z')))).toBe(
      'Tempo até a decolagem: 1 hora, 1 minuto e 1 segundo',
    );
  });

  it('omite os dias quando é zero e muda o texto depois da hora prevista', () => {
    expect(describeCountdown(getCountdown(LAUNCH, at('2026-12-04T20:05:00Z')))).toBe(
      'Tempo desde a hora prevista: 0 horas, 5 minutos e 0 segundos',
    );
  });
});

describe('hasPreciseTime', () => {
  it('só considera exatas as precisões de hora, minuto e segundo', () => {
    expect(['Second', 'Minute', 'Hour'].every(hasPreciseTime)).toBe(true);
    expect(['Day', 'Month', 'Year', null].some(hasPreciseTime)).toBe(false);
  });
});
