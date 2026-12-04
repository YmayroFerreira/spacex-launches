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

/** Precisões em que a LL2 sabe pelo menos o DIA do lançamento. */
const DAY_PRECISIONS = new Set([...TIME_PRECISIONS, 'Day']);

/**
 * Dia e mês curtos para o "calendário" da linha do tempo: { day: '04', month: 'dez' }.
 * Devolve null quando a LL2 não sabe o dia (precisão de semana, mês, ano...).
 */
export function formatDayBadge(
  iso: string,
  precision: string | null,
  timeZone?: string,
): { day: string; month: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || (precision !== null && !DAY_PRECISIONS.has(precision))) return null;

  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone }).format(date);

  return { day: part({ day: '2-digit' }), month: part({ month: 'short' }).replace('.', '') };
}
