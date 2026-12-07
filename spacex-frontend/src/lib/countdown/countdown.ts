export interface Countdown {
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
  const total = Math.floor(Math.abs(diff) / SECOND) * SECOND;

  return {
    sign: diff > 0 ? '-' : '+',
    days: Math.floor(total / DAY),
    hours: Math.floor((total % DAY) / HOUR),
    minutes: Math.floor((total % HOUR) / MINUTE),
    seconds: Math.floor((total % MINUTE) / SECOND),
  };
}

const plural = (value: number, singular: string, pluralForm: string) =>
  `${value} ${value === 1 ? singular : pluralForm}`;

export function describeCountdown({ sign, days, hours, minutes, seconds }: Countdown): string {
  const parts = [
    ...(days > 0 ? [plural(days, 'dia', 'dias')] : []),
    plural(hours, 'hora', 'horas'),
    plural(minutes, 'minuto', 'minutos'),
    plural(seconds, 'segundo', 'segundos'),
  ];
  const text = `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`;
  return sign === '-' ? `Tempo até a decolagem: ${text}` : `Tempo desde a hora prevista: ${text}`;
}

export function hasPreciseTime(datePrecision: string | null): boolean {
  return datePrecision === 'Second' || datePrecision === 'Minute' || datePrecision === 'Hour';
}
