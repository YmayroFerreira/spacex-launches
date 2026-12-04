/**
 * Precisão da data de um lançamento: o quanto a LL2 sabe sobre QUANDO ele acontece.
 *
 * A LL2 manda o nome em net_precision.name. Nomes vistos na API: "Second", "Minute",
 * "Hour", "Day", "Week", "Month", "Quarter 1" a "Quarter 4", "Half 1", "Half 2" e "Year".
 * Este é o ÚNICO lugar que interpreta esses nomes: o texto da data (format.ts) e os
 * grupos da linha do tempo (timeline.ts) usam a mesma leitura e não têm como discordar.
 */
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
  // Sem precisão informada: trata como data exata (era o comportamento da API antiga).
  if (name === null || TIME_NAMES.has(name)) return { kind: 'time' };
  if (name === 'Day') return { kind: 'day' };
  if (name === 'Week') return { kind: 'week' };
  if (name === 'Month') return { kind: 'month' };

  // "Quarter 4" = 4º trimestre; "Half 2" = 2º semestre.
  const period = /^(Quarter|Half) (\d)$/.exec(name);
  if (period) return { kind: period[1] === 'Quarter' ? 'quarter' : 'half', number: Number(period[2]) };

  // "Year" e qualquer nome que a LL2 venha a criar: mostra só o ano. Errar para menos
  // exatidão é melhor do que inventar um mês que ninguém anunciou.
  return { kind: 'year' };
}

/**
 * Fuso para exibir a data. Hora exata: no fuso de quem lê (undefined = fuso do navegador).
 * Data aproximada: em UTC, porque a LL2 guarda esses "chutes" à meia-noite UTC
 * (ex.: 2027-01-06T00:00Z para "6 de janeiro"). Convertida para o Brasil (UTC-3), essa
 * meia-noite viraria 21h do dia 5, e o lançamento apareceria um dia (ou um mês) antes.
 */
export function displayTimeZone(precision: DatePrecision, timeZone?: string): string | undefined {
  return precision.kind === 'time' ? timeZone : 'UTC';
}
