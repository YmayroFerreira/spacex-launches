import { describe, expect, it } from 'vitest';
import type { Launch } from '../../api/types';
import { nextLaunch } from '../../test/fixtures';
import { groupByPeriod } from './timeline';

const launch = (id: string, date: string, datePrecision: string | null = 'Second'): Launch => ({
  ...nextLaunch,
  id,
  date,
  datePrecision,
});

describe('groupByPeriod', () => {
  it('agrupa lançamentos do mesmo mês, mantendo a ordem', () => {
    const groups = groupByPeriod(
      [launch('a', '2026-12-04T20:00:00Z'), launch('b', '2026-12-20T10:00:00Z'), launch('c', '2027-01-03T10:00:00Z')],
      'UTC',
    );

    expect(groups.map((group) => [group.label, group.launches.map((item) => item.id)])).toEqual([
      ['Dezembro de 2026', ['a', 'b']],
      ['Janeiro de 2027', ['c']],
    ]);
  });

  it('usa só o ano quando a LL2 não sabe o mês', () => {
    const [group] = groupByPeriod([launch('x', '2027-01-01T00:00:00Z', 'Year')], 'UTC');
    expect(group?.label).toBe('2027 (mês a definir)');
  });

  it('separa trimestre e ano do mês, mesmo com a mesma data provisória (dados reais da LL2)', () => {
    // A LL2 guarda "dezembro", "4º trimestre" e "2026" todos como 31/12/2026, intercalados.
    const end = '2026-12-31T00:00:00Z';
    const groups = groupByPeriod(
      [
        launch('nrol', '2026-12-05T19:48:00Z', 'Minute'),
        launch('starship', end, 'Month'),
        launch('sda-1', end, 'Quarter 4'),
        launch('starlink', end, 'Month'),
        launch('ussf', end, 'Year'),
        launch('sda-2', end, 'Quarter 4'),
        launch('griffin', '2027-01-06T00:00:00Z', 'Day'),
      ],
      'America/Sao_Paulo',
    );

    expect(groups.map((group) => [group.label, group.launches.map((item) => item.id)])).toEqual([
      ['Dezembro de 2026', ['nrol', 'starship', 'starlink']],
      ['4º trimestre de 2026', ['sda-1', 'sda-2']],
      ['2026 (mês a definir)', ['ussf']],
      // Em São Paulo, 06/01 00:00 UTC seria 05/01; como a precisão é de dia, fica em janeiro.
      ['Janeiro de 2027', ['griffin']],
    ]);
  });

  it('respeita o fuso: 00:30 UTC de 1º de janeiro ainda é dezembro em São Paulo', () => {
    const [group] = groupByPeriod([launch('y', '2027-01-01T00:30:00Z')], 'America/Sao_Paulo');
    expect(group?.label).toBe('Dezembro de 2026');
  });
});
