import { describe, expect, it } from 'vitest';
import { getStatusDisplay } from './status';

describe('getStatusDisplay', () => {
  it('traduz o status pelo id da LL2', () => {
    expect(getStatusDisplay({ id: 1, name: 'Go for Launch', abbrev: 'Go', description: null })).toEqual({
      label: 'Confirmado',
      tone: 'go',
    });
    expect(getStatusDisplay({ id: 4, name: 'Launch Failure', abbrev: 'Failure', description: null }).tone).toBe(
      'failure',
    );
  });

  it('falha parcial é "sério": entre a cautela (em espera) e o crítico (falha)', () => {
    expect(
      getStatusDisplay({ id: 7, name: 'Launch was a Partial Failure', abbrev: 'Partial Failure', description: null })
        .tone,
    ).toBe('serious');
  });

  it('usa a sigla original para um status que ainda não conhecemos', () => {
    expect(getStatusDisplay({ id: 99, name: 'Novo status', abbrev: 'New', description: null })).toEqual({
      label: 'New',
      tone: 'neutral',
    });
  });
});
