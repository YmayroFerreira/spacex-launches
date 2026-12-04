import { describe, expect, it } from 'vitest';
import { formatCountdown, getCountdown, hasPreciseTime } from './countdown';

const LAUNCH = '2026-12-04T20:00:00Z';
const at = (iso: string) => new Date(iso).getTime();

describe('getCountdown / formatCountdown', () => {
  it('conta o tempo que falta, com dias quando passa de 24h', () => {
    const countdown = getCountdown(LAUNCH, at('2026-12-02T15:47:51Z'));
    expect(countdown).toEqual({ sign: '-', days: 2, hours: 4, minutes: 12, seconds: 9 });
    expect(formatCountdown(countdown)).toBe('T- 2d 04:12:09');
  });

  it('omite os dias quando falta menos de 24h', () => {
    expect(formatCountdown(getCountdown(LAUNCH, at('2026-12-04T19:59:30Z')))).toBe('T- 00:00:30');
  });

  it('vira T+ depois da hora prevista', () => {
    expect(formatCountdown(getCountdown(LAUNCH, at('2026-12-04T20:05:00Z')))).toBe('T+ 00:05:00');
  });

  it('não pula um segundo por causa dos milissegundos', () => {
    // faltam 9,999s: mostra 9, e não 10
    expect(formatCountdown(getCountdown(LAUNCH, at('2026-12-04T19:59:50.001Z')))).toBe('T- 00:00:09');
  });
});

describe('hasPreciseTime', () => {
  it('só considera exatas as precisões de hora, minuto e segundo', () => {
    expect(['Second', 'Minute', 'Hour'].every(hasPreciseTime)).toBe(true);
    expect(['Day', 'Month', 'Year', null].some(hasPreciseTime)).toBe(false);
  });
});
