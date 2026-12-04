/**
 * Contagem regressiva no padrão de lançamentos: "T-" antes da decolagem, "T+" depois.
 * Funções puras (recebem o "agora" por parâmetro), por isso são fáceis de testar.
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
  // Descarta os milissegundos: com 9,999 s restantes, mostra 9 (e não 10).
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

/**
 * Versão em texto corrido, para leitores de tela (os blocos visuais "02 | 04 | 12 | 09"
 * não fazem sentido lidos em voz alta).
 * Ex.: "Tempo até a decolagem: 2 dias, 4 horas, 12 minutos e 9 segundos".
 */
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

/**
 * Só faz sentido contar os segundos quando a LL2 sabe a hora exata.
 * Com precisão de dia, mês etc., a contagem seria enganosa.
 */
export function hasPreciseTime(datePrecision: string | null): boolean {
  return datePrecision === 'Second' || datePrecision === 'Minute' || datePrecision === 'Hour';
}
