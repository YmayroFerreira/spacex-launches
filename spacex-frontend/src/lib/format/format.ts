import { displayTimeZone, parsePrecision } from '../precision/precision';

export function formatLaunchDate(iso: string, precisionName: string | null, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Data indefinida';

  const precision = parsePrecision(precisionName);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: displayTimeZone(precision, timeZone) }).format(date);
  const year = () => format({ year: 'numeric' });

  switch (precision.kind) {
    case 'time':
      return format({ dateStyle: 'long', timeStyle: 'short' });
    case 'day':
      return format({ dateStyle: 'long' });
    case 'week':
      return `Semana de ${format({ dateStyle: 'long' })}`;
    case 'month':
      return format({ month: 'long', year: 'numeric' });
    case 'quarter':
      return `${precision.number}º trimestre de ${year()}`;
    case 'half':
      return `${precision.number}º semestre de ${year()}`;
    case 'year':
      return year();
  }
}

export function formatDayBadge(
  iso: string,
  precisionName: string | null,
  timeZone?: string,
): { day: string; month: string } | null {
  const date = new Date(iso);
  const precision = parsePrecision(precisionName);
  if (Number.isNaN(date.getTime()) || (precision.kind !== 'time' && precision.kind !== 'day')) return null;

  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: displayTimeZone(precision, timeZone) }).format(date);

  return { day: part({ day: '2-digit' }), month: part({ month: 'short' }).replace('.', '') };
}
