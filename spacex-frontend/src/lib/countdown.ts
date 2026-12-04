/**
 * Contagem regressiva no padrão de lançamentos: "T-" antes da decolagem, "T+" depois.
 * Função pura (recebe o "agora" por parâmetro), por isso é fácil de testar.
 */

export interface Countdown {
  /** '-' = falta; '+' = já passou da hora prevista. */
  sign: '-' | '+';
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function getCountdown(targetIso: string, now: number): Countdown {
  const diff = new Date(targetIso).getTime() - now;
  // Arredonda para segundos inteiros "para baixo" no sentido do tempo restante.
  const total = Math.floor(Math.abs(diff) / SECOND) * SECOND;

  return {
    sign: diff > 0 ? '-' : '+',
    days: Math.floor(total / DAY),
    hours: Math.floor((total % DAY) / HOUR),
    minutes: Math.floor((total % HOUR) / MINUTE),
    seconds: Math.floor((total % MINUTE) / SECOND),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Ex.: "T- 2d 04:12:09" ou "T+ 00:05:00". */
export function formatCountdown({ sign, days, hours, minutes, seconds }: Countdown): string {
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return `T${sign} ${days > 0 ? `${days}d ` : ''}${clock}`;
}

/**
 * Só faz sentido contar os segundos quando a LL2 sabe a hora exata.
 * Com precisão de dia, mês etc., a contagem seria enganosa.
 */
export function hasPreciseTime(datePrecision: string | null): boolean {
  return datePrecision === 'Second' || datePrecision === 'Minute' || datePrecision === 'Hour';
}
