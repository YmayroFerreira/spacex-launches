import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HERO_VARIANT_TIMEOUT_MS, readVariantOverride, toHeroVariant, useHeroImageVariant } from './heroVariant';

/**
 * O PostHog de verdade é trocado por um falso: o teste controla QUANDO as flags
 * "chegam" e com qual valor, sem rede. vi.hoisted cria os objetos antes do vi.mock,
 * que o Vitest move para o topo do arquivo.
 */
type FlagsCallback = (
  flags: string[],
  variants: Record<string, unknown>,
  context?: { errorsLoading?: boolean },
) => void;

const fake = vi.hoisted(() => ({
  enabled: true,
  listeners: new Set<FlagsCallback>(),
  getFeatureFlag: vi.fn(),
  registerProperties: vi.fn(),
  hotjarEvent: vi.fn(),
}));

vi.mock('./posthog', () => ({
  FEATURE_FLAGS: { heroImage: 'hero-image' },
  isAnalyticsEnabled: () => fake.enabled,
  registerProperties: fake.registerProperties,
  posthog: {
    getFeatureFlag: fake.getFeatureFlag,
    onFeatureFlags: (callback: FlagsCallback) => {
      fake.listeners.add(callback);
      return () => fake.listeners.delete(callback);
    },
  },
}));

vi.mock('./hotjar', () => ({ hotjarEvent: fake.hotjarEvent }));

/** Simula o PostHog terminando de carregar as flags. */
function flagsLoaded(variant: unknown, context?: { errorsLoading?: boolean }) {
  fake.getFeatureFlag.mockReturnValue(variant);
  act(() => {
    for (const listener of fake.listeners) listener([], {}, context);
  });
}

beforeEach(() => {
  fake.enabled = true;
  fake.listeners.clear();
});

describe('useHeroImageVariant', () => {
  it('começa indefinida e usa a variante sorteada pelo PostHog', () => {
    const { result } = renderHook(() => useHeroImageVariant());
    expect(result.current).toBeUndefined();

    flagsLoaded('test');

    expect(result.current).toBe('test');
    expect(fake.getFeatureFlag).toHaveBeenCalledWith('hero-image');
    expect(fake.registerProperties).toHaveBeenCalledWith({ hero_variant_shown: 'test' });
    expect(fake.hotjarEvent).toHaveBeenCalledWith('hero_variant_test');
  });

  it('não muda depois de decidida, mesmo que as flags sejam recarregadas', () => {
    const { result } = renderHook(() => useHeroImageVariant());
    flagsLoaded('test');
    flagsLoaded('control');

    expect(result.current).toBe('test');
    expect(fake.listeners.size).toBe(0); // parou de ouvir
  });

  it('cai no controle se o PostHog demorar demais', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useHeroImageVariant());

    act(() => vi.advanceTimersByTime(HERO_VARIANT_TIMEOUT_MS));

    expect(result.current).toBe('control');
    expect(fake.getFeatureFlag).not.toHaveBeenCalled(); // não conta como exposição
    expect(fake.registerProperties).toHaveBeenCalledWith({ hero_variant_shown: 'control' });
  });

  it('cai no controle se o PostHog falhar ao carregar as flags', () => {
    const { result } = renderHook(() => useHeroImageVariant());
    flagsLoaded(undefined, { errorsLoading: true });
    expect(result.current).toBe('control');
  });

  it('usa o controle na hora quando o PostHog está desligado (sem chave)', () => {
    fake.enabled = false;
    const { result } = renderHook(() => useHeroImageVariant());

    expect(result.current).toBe('control');
    expect(fake.listeners.size).toBe(0);
  });

  it('respeita ?ab=test na URL sem consultar nem avisar o PostHog', () => {
    window.history.replaceState(null, '', '/?ab=test');
    const { result } = renderHook(() => useHeroImageVariant());

    expect(result.current).toBe('test');
    expect(fake.getFeatureFlag).not.toHaveBeenCalled();
    expect(fake.registerProperties).not.toHaveBeenCalled();
    expect(fake.hotjarEvent).not.toHaveBeenCalled();
  });
});

describe('funções auxiliares', () => {
  it('toHeroVariant: só "test" é teste; o resto é controle', () => {
    expect(toHeroVariant('test')).toBe('test');
    for (const value of ['control', undefined, false, true, 'outra']) {
      expect(toHeroVariant(value)).toBe('control');
    }
  });

  it('readVariantOverride: aceita só valores conhecidos', () => {
    expect(readVariantOverride('?ab=test')).toBe('test');
    expect(readVariantOverride('?ab=control&x=1')).toBe('control');
    expect(readVariantOverride('?ab=qualquer')).toBeUndefined();
    expect(readVariantOverride('')).toBeUndefined();
  });
});
