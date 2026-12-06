import type { Launch } from '../../api/types';
import { formatLaunchDate } from '../format/format';

/**
 * Ficha técnica de um lançamento: pares [rótulo, valor], só com o que a LL2 informou.
 * Função pura (sem React), usada pela página de detalhes e testada sozinha.
 */
export function launchFacts(launch: Launch): Array<[string, string]> {
  const items: Array<[string, string | null | undefined]> = [
    ['Foguete', launch.rocket],
    ['Missão', launch.mission?.name],
    ['Tipo de missão', launch.mission?.type],
    ['Órbita', launch.mission?.orbit],
    ['Plataforma', launch.launchPad?.name],
    ['Local', launch.launchPad?.location],
    ['Janela', formatWindow(launch)],
    ['Chance de clima favorável', launch.probability === null ? null : `${launch.probability}%`],
    ['Situação', launch.status.description],
    ['Motivo da falha', launch.failReason],
  ];
  return items.filter((item): item is [string, string] => Boolean(item[1]));
}

/**
 * Janela de lançamento: o intervalo em que a decolagem pode acontecer.
 * No mesmo dia, a data aparece uma vez só: "4 de dezembro de 2026, das 20:02 às 23:02".
 */
export function formatWindow({ windowStart, windowEnd }: Launch, timeZone?: string): string | null {
  if (!windowStart || !windowEnd) return null;

  const start = new Date(windowStart);
  const end = new Date(windowEnd);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  const day = (date: Date) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone }).format(date);
  const time = (date: Date) => new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short', timeZone }).format(date);

  if (start.getTime() === end.getTime()) return `${day(start)} às ${time(start)} (instantânea)`;
  if (day(start) === day(end)) return `${day(start)}, das ${time(start)} às ${time(end)}`;
  return `${formatLaunchDate(windowStart, 'Minute', timeZone)} até ${formatLaunchDate(windowEnd, 'Minute', timeZone)}`;
}
