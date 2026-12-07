import { useEffect, useState } from 'react';
import { contentsquareVariable } from './contentsquare';
import { FEATURE_FLAGS, isAnalyticsEnabled, posthog, registerProperties } from './posthog';

export type HeroVariant = 'control' | 'test';

export const HERO_VARIANT_TIMEOUT_MS = 2000;

export function toHeroVariant(value: unknown): HeroVariant {
  return value === 'test' ? 'test' : 'control';
}

export function readVariantOverride(search: string): HeroVariant | undefined {
  const value = new URLSearchParams(search).get('ab');
  return value === 'test' || value === 'control' ? value : undefined;
}

function reportHeroVariant(variant: HeroVariant): void {
  registerProperties({ hero_variant_shown: variant });
  contentsquareVariable('hero_variant', variant);
}

let visitVariant: { variant: HeroVariant; forced: boolean } | undefined;

export function forgetHeroVariant(): void {
  visitVariant = undefined;
}

function initialVariant(): HeroVariant | undefined {
  if (visitVariant) return visitVariant.variant;

  const override = readVariantOverride(window.location.search);
  if (override) {
    visitVariant = { variant: override, forced: true };
    return override;
  }
  return isAnalyticsEnabled() ? undefined : 'control';
}

export function useHeroVariant(): HeroVariant | undefined {
  const [variant, setVariant] = useState(initialVariant);

  useEffect(() => {
    if (variant) return;

    let finished = false;
    const decide = (decided: HeroVariant) => {
      if (finished) return;
      finished = true;
      setVariant(decided);
    };

    const timer = setTimeout(() => decide('control'), HERO_VARIANT_TIMEOUT_MS);

    const unsubscribe = posthog.onFeatureFlags((_flags, _variants, context) => {
      if (context?.errorsLoading) {
        decide('control');
        return;
      }
      decide(toHeroVariant(posthog.getFeatureFlag(FEATURE_FLAGS.heroLayout)));
    });

    return () => {
      finished = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [variant]);

  useEffect(() => {
    if (variant && !visitVariant) {
      visitVariant = { variant, forced: false };
      reportHeroVariant(variant);
    }
  }, [variant]);

  return variant;
}
