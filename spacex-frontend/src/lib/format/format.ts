import { displayTimeZone, parsePrecision } from '../precision/precision';

/**
 * Formatação de datas dos lançamentos em português.
 *
 * A LL2 informa a PRECISÃO da data (datePrecision). Um lançamento previsto só para
 * "dezembro de 2027" não deve aparecer como "1 de dezembro de 2027 às 00:00",
 * o que daria uma falsa impressão de exatidão. A leitura da precisão fica em precision.ts.
 */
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

/**
 * Dia e mês curtos para o "calendário" da linha do tempo: { day: '04', month: 'dez' }.
 * Devolve null quando a LL2 não sabe o dia (precisão de semana, mês, ano...).
 */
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
