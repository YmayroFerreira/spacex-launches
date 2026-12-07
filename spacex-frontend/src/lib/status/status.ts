import type { Launch } from '../../api/types';

export type StatusTone = 'go' | 'success' | 'failure' | 'warning' | 'serious' | 'progress' | 'neutral';

interface StatusDisplay {
  label: string;
  tone: StatusTone;
}

const STATUS_BY_ID: Record<number, StatusDisplay> = {
  1: { label: 'Confirmado', tone: 'go' },
  2: { label: 'A definir', tone: 'neutral' },
  3: { label: 'Sucesso', tone: 'success' },
  4: { label: 'Falha', tone: 'failure' },
  5: { label: 'Em espera', tone: 'warning' },
  6: { label: 'Em voo', tone: 'progress' },
  7: { label: 'Falha parcial', tone: 'serious' },
  8: { label: 'A confirmar', tone: 'neutral' },
  9: { label: 'Carga implantada', tone: 'success' },
};

export function getStatusDisplay(status: Launch['status']): StatusDisplay {
  return STATUS_BY_ID[status.id] ?? { label: status.abbrev, tone: 'neutral' };
}
