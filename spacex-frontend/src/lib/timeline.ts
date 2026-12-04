import type { Launch } from '../api/types';

/** Precisões grosseiras: a LL2 não sabe nem o mês (só trimestre, semestre ou ano). */
const COARSER_THAN_MONTH = new Set(['Quarter', 'Half', 'Year', 'FiscalYear']);

export interface LaunchGroup {
  /** Identificador estável do grupo (ex.: '2026-12' ou '2027'). */
  key: string;
  /** Título exibido (ex.: 'Dezembro de 2026' ou '2027'). */
  label: string;
  launches: Launch[];
}

/**
 * Agrupa lançamentos (já em ordem de data) por mês, para a linha do tempo.
 *
 * Só junta itens VIZINHOS com o mesmo mês: a ordem que veio do backend é mantida.
 * Lançamentos em que a LL2 só sabe o ano vão para um grupo com o ano.
 */
export function groupByMonth(launches: Launch[], timeZone?: string): LaunchGroup[] {
  const groups: LaunchGroup[] = [];

  for (const launch of launches) {
    const { key, label } = groupOf(launch, timeZone);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.launches.push(launch);
    } else {
      groups.push({ key, label, launches: [launch] });
    }
  }

  return groups;
}

function groupOf(launch: Launch, timeZone?: string): { key: string; label: string } {
  const date = new Date(launch.date);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone }).format(date);
  const year = format({ year: 'numeric' });

  if (launch.datePrecision && COARSER_THAN_MONTH.has(launch.datePrecision)) {
    return { key: year, label: `${year} (mês a definir)` };
  }

  const month = format({ month: 'long' });
  const monthNumber = format({ month: '2-digit' });
  return { key: `${year}-${monthNumber}`, label: `${capitalize(month)} de ${year}` };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
