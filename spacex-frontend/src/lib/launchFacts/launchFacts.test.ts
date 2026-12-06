import { describe, expect, it } from 'vitest';
import { nextLaunch } from '../../test/fixtures';
import { formatWindow, launchFacts } from './launchFacts';

describe('launchFacts', () => {
  it('lista só o que a LL2 informou, na ordem da ficha', () => {
    const labels = launchFacts(nextLaunch).map(([label]) => label);

    expect(labels).toEqual([
      'Foguete',
      'Missão',
      'Tipo de missão',
      'Órbita',
      'Plataforma',
      'Local',
      'Janela',
      'Situação',
    ]); // sem "Chance de clima" (probability: null) nem "Motivo da falha" (failReason: null)
  });

  it('formata a probabilidade e mostra o motivo da falha quando existem', () => {
    const facts = new Map(launchFacts({ ...nextLaunch, probability: 90, failReason: 'Anomalia no 2º estágio' }));

    expect(facts.get('Chance de clima favorável')).toBe('90%');
    expect(facts.get('Motivo da falha')).toBe('Anomalia no 2º estágio');
  });
});

describe('formatWindow', () => {
  // Fuso fixo para o teste dar o mesmo resultado em qualquer máquina.
  const UTC = 'UTC';

  it('mesmo dia: a data aparece uma vez só', () => {
    expect(formatWindow(nextLaunch, UTC)).toBe('4 de dezembro de 2026, das 20:02 às 23:02');
  });

  it('dias diferentes: data e hora completas nas duas pontas', () => {
    const overnight = { ...nextLaunch, windowEnd: '2026-12-05T01:30:00Z' };
    expect(formatWindow(overnight, UTC)).toBe('4 de dezembro de 2026 às 20:02 até 5 de dezembro de 2026 às 01:30');
  });

  it('janela instantânea: início igual ao fim', () => {
    const instant = { ...nextLaunch, windowEnd: nextLaunch.windowStart };
    expect(formatWindow(instant, UTC)).toBe('4 de dezembro de 2026 às 20:02 (instantânea)');
  });

  it('sem janela informada: null', () => {
    expect(formatWindow({ ...nextLaunch, windowStart: null })).toBeNull();
  });
});
