import type { Launch } from '../../api/types';
import { displayTimeZone, parsePrecision } from '../precision/precision';

export interface LaunchGroup {
  key: string;
  label: string;
  launches: Launch[];
}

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
