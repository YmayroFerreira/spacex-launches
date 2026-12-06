import type { Launch } from '../../api/types';

/** Cor do selo de status (cada tom vira uma classe CSS; cores do padrão Astro UXDS). */
export type StatusTone = 'go' | 'success' | 'failure' | 'warning' | 'serious' | 'progress' | 'neutral';

interface StatusDisplay {
  label: string;
  tone: StatusTone;
}

/**
 * Status da LL2 por id (os ids são fixos na LL2; os nomes vêm em inglês).
 * Traduzir pelo id, e não pelo texto, não quebra se a LL2 mudar a redação.
 */
const STATUS_BY_ID: Record<number, StatusDisplay> = {
  1: { label: 'Confirmado', tone: 'go' }, // Go for Launch
  2: { label: 'A definir', tone: 'neutral' }, // To Be Determined
  3: { label: 'Sucesso', tone: 'success' }, // Launch Successful
  4: { label: 'Falha', tone: 'failure' }, // Launch Failure
  5: { label: 'Em espera', tone: 'warning' }, // On Hold
  6: { label: 'Em voo', tone: 'progress' }, // Launch in Flight
  7: { label: 'Falha parcial', tone: 'serious' }, // Launch was a Partial Failure
  8: { label: 'A confirmar', tone: 'neutral' }, // To Be Confirmed
  9: { label: 'Carga implantada', tone: 'success' }, // Payload Deployed
};

/** Rótulo em português e cor do status. Status desconhecido: usa a sigla original da LL2. */
export function getStatusDisplay(status: Launch['status']): StatusDisplay {
  return STATUS_BY_ID[status.id] ?? { label: status.abbrev, tone: 'neutral' };
}
