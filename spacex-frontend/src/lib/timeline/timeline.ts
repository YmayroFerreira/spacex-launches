import type { Launch } from '../../api/types';
import { displayTimeZone, parsePrecision } from '../precision/precision';

export interface LaunchGroup {
  /** Identificador estável do grupo (ex.: '2026-12', '2026-T4' ou '2027'). */
  key: string;
  /** Título exibido (ex.: 'Dezembro de 2026', '4º trimestre de 2026' ou '2027 (mês a definir)'). */
  label: string;
  launches: Launch[];
}

/**
 * Agrupa os lançamentos de uma página pelo período em que acontecem, para a linha do tempo.
 *
 * Quem tem data conhecida (hora, dia, semana ou mês) entra no grupo do mês. Quem só tem
 * trimestre, semestre ou ano ganha um grupo próprio: "4º trimestre de 2026" NÃO é
 * "dezembro de 2026", mesmo que a LL2 guarde os dois como 31/12/2026 (ela usa o último
 * dia do período como data provisória, e por isso eles chegam intercalados).
 *
 * Os grupos saem na ordem em que aparecem pela primeira vez, e cada lançamento mantém
 * a ordem que veio do backend dentro do seu grupo. Um Map junta itens do mesmo grupo
 * mesmo quando não são vizinhos, e garante que cada grupo (e cada key do React) é único.
 */
export function groupByPeriod(launches: Launch[], timeZone?: string): LaunchGroup[] {
  const groups = new Map<string, LaunchGroup>();

  for (const launch of launches) {
    const { key, label } = groupOf(launch, timeZone);
    const group = groups.get(key);
    if (group) {
      group.launches.push(launch);
    } else {
      groups.set(key, { key, label, launches: [launch] });
    }
  }

  return [...groups.values()];
}

function groupOf(launch: Launch, timeZone?: string): { key: string; label: string } {
  const precision = parsePrecision(launch.datePrecision);
  const date = new Date(launch.date);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: displayTimeZone(precision, timeZone) }).format(date);
  const year = format({ year: 'numeric' });

  switch (precision.kind) {
    case 'quarter':
      return { key: `${year}-T${precision.number}`, label: `${precision.number}º trimestre de ${year}` };
    case 'half':
      return { key: `${year}-S${precision.number}`, label: `${precision.number}º semestre de ${year}` };
    case 'year':
      return { key: year, label: `${year} (mês a definir)` };
    default: {
      const month = format({ month: 'long' });
      const monthNumber = format({ month: '2-digit' });
      return { key: `${year}-${monthNumber}`, label: `${capitalize(month)} de ${year}` };
    }
  }
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
