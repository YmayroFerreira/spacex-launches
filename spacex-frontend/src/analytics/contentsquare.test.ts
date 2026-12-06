import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** O ID da tag vem do env; cada teste escolhe o seu e importa o módulo do zero. */
const fakeEnv = vi.hoisted(() => ({ contentsquare: { tagId: undefined as string | undefined } }));
vi.mock('../config/env', () => ({ env: fakeEnv }));

async function loadModule() {
  vi.resetModules();
  return import('./contentsquare');
}

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  for (const script of document.head.querySelectorAll('script')) script.remove();
  delete window._uxa;
  fakeEnv.contentsquare.tagId = undefined;
});

describe('Contentsquare', () => {
  it('sem ID: não baixa o script e ignora os comandos', async () => {
    const cs = await loadModule();

    expect(cs.initContentsquare()).toBe(false);
    cs.contentsquarePageview('/proximos');
    cs.contentsquareVariable('hero_variant', 'test');

    expect(document.head.querySelector('script')).toBeNull();
    expect(window._uxa).toBeUndefined();
  });

  it('com ID: carrega a tag da Contentsquare e envia os comandos pela fila _uxa', async () => {
    fakeEnv.contentsquare.tagId = '90d53f69593a0';
    const cs = await loadModule();

    expect(cs.initContentsquare()).toBe(true);
    const script = document.head.querySelector('script');
    expect(script?.src).toBe('https://t.contentsquare.net/uxa/90d53f69593a0.js');
    expect(script?.async).toBe(true);

    cs.contentsquareVariable('hero_variant', 'test');
    cs.contentsquarePageview('/lancamento/abc');
    expect(window._uxa).toEqual([
      ['trackDynamicVariable', { key: 'hero_variant', value: 'test' }],
      ['trackPageview', '/lancamento/abc'],
    ]);
  });
});
