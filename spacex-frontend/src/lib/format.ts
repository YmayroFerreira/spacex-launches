/**
 * Formatação de datas dos lançamentos em português.
 *
 * A LL2 informa a PRECISÃO da data (datePrecision). Um lançamento previsto só para
 * "dezembro de 2027" não deve aparecer como "1 de dezembro de 2027 às 00:00",
 * o que daria uma falsa impressão de exatidão.
 */

const TIME_PRECISIONS = new Set(['Second', 'Minute', 'Hour']);

export function formatLaunchDate(iso: string, precision: string | null, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Data indefinida';

  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone }).format(date);

  if (precision === null || TIME_PRECISIONS.has(precision)) {
    return format({ dateStyle: 'long', timeStyle: 'short' });
  }
  if (precision === 'Day') return format({ dateStyle: 'long' });
  if (precision === 'Week') return `Semana de ${format({ dateStyle: 'long' })}`;
  if (precision === 'Month') return format({ month: 'long', year: 'numeric' });
  return format({ year: 'numeric' });
}
