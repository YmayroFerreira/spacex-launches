import { describe, expect, it } from 'vitest';
import type { Launch } from '../api/types';
import { nextLaunch } from '../test/fixtures';
import { groupByMonth } from './timeline';

const launch = (id: string, date: string, datePrecision: string | null = 'Second'): Launch => ({
  ...nextLaunch,
  id,
  date,
  datePrecision,
});

describe('groupByMonth', () => {
  it('agrupa lançamentos vizinhos do mesmo mês, mantendo a ordem', () => {
    const groups = groupByMonth(
      [launch('a', '2026-12-04T20:00:00Z'), launch('b', '2026-12-20T10:00:00Z'), launch('c', '2027-01-03T10:00:00Z')],
      'UTC',
    );

    expect(groups.map((group) => [group.label, group.launches.map((item) => item.id)])).toEqual([
      ['Dezembro de 2026', ['a', 'b']],
      ['Janeiro de 2027', ['c']],
    ]);
  });

  it('usa só o ano quando a LL2 não sabe o mês', () => {
    const [group] = groupByMonth([launch('x', '2027-01-01T00:00:00Z', 'Year')], 'UTC');
    expect(group?.label).toBe('2027 (mês a definir)');
  });

  it('respeita o fuso: 00:30 UTC de 1º de janeiro ainda é dezembro em São Paulo', () => {
    const [group] = groupByMonth([launch('y', '2027-01-01T00:30:00Z')], 'America/Sao_Paulo');
    expect(group?.label).toBe('Dezembro de 2026');
  });
});
