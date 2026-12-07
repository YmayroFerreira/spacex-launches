export type DatePrecision =
  | { kind: 'time' }
  | { kind: 'day' }
  | { kind: 'week' }
  | { kind: 'month' }
  | { kind: 'quarter'; number: number }
  | { kind: 'half'; number: number }
  | { kind: 'year' };

const TIME_NAMES = new Set(['Second', 'Minute', 'Hour']);

export function parsePrecision(name: string | null): DatePrecision {
  if (name === null || TIME_NAMES.has(name)) return { kind: 'time' };
  if (name === 'Day') return { kind: 'day' };
  if (name === 'Week') return { kind: 'week' };
  if (name === 'Month') return { kind: 'month' };

  const period = /^(Quarter|Half) (\d)$/.exec(name);
  if (period) return { kind: period[1] === 'Quarter' ? 'quarter' : 'half', number: Number(period[2]) };

  return { kind: 'year' };
}

export function displayTimeZone(precision: DatePrecision, timeZone?: string): string | undefined {
  return precision.kind === 'time' ? timeZone : 'UTC';
}
