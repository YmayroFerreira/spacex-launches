import { useEffect, useState } from 'react';
import { hotjarEvent } from './hotjar';
import { FEATURE_FLAGS, isAnalyticsEnabled, posthog, registerProperties } from './posthog';

/**
 * Teste A/B do destaque (hero).
 *
 * - control: destaque SEM a imagem do foguete (a versão "de sempre").
 * - test:    destaque COM a imagem do foguete.
 *
 * Hipótese: a imagem chama atenção para o próximo lançamento e aumenta os
 * cliques em "Ver detalhes" (evento launch_details_clicked).
 */
export type HeroVariant = 'control' | 'test';

/** Se o PostHog não responder nesse tempo, a pessoa vê o controle (não esperamos para sempre). */
export const HERO_VARIANT_TIMEOUT_MS = 2000;

/** Qualquer valor diferente de 'test' (undefined, false, variante desconhecida) vira controle. */
export function toHeroVariant(value: unknown): HeroVariant {
  return value === 'test' ? 'test' : 'control';
}

/**
 * Força uma variante pela URL (?ab=test ou ?ab=control), para demonstrar as duas
 * versões sem depender do sorteio do PostHog. Nesses casos nada é enviado ao
 * PostHog/Hotjar, para não sujar o resultado do experimento.
 */
export function readVariantOverride(search: string): HeroVariant | undefined {
  const value = new URLSearchParams(search).get('ab');
  return value === 'test' || value === 'control' ? value : undefined;
}

/** Grava a variante que a pessoa REALMENTE viu, no PostHog e no Hotjar. */
function reportHeroVariant(variant: HeroVariant): void {
  registerProperties({ hero_variant_shown: variant });
  hotjarEvent(`hero_variant_${variant}`);
}

/**
 * Devolve a variante do teste A/B, ou undefined enquanto ela ainda não foi decidida
 * (nesse intervalo o destaque mostra um esqueleto, para não "piscar" a versão errada).
 *
 * Depois de decidida, a variante não muda mais durante a visita.
 */
export function useHeroImageVariant(): HeroVariant | undefined {
  // Inicializadores "preguiçosos": rodam só na primeira renderização.
  const [override] = useState(() => readVariantOverride(window.location.search));
  const [decided, setDecided] = useState<HeroVariant | undefined>(() => (isAnalyticsEnabled() ? undefined : 'control'));

  // Pergunta ao PostHog a variante desta pessoa.
  useEffect(() => {
    if (override || decided) return;

    let finished = false;
    const decide = (variant: HeroVariant) => {
      if (finished) return;
      finished = true;
      setDecided(variant);
    };

    const timer = setTimeout(() => decide('control'), HERO_VARIANT_TIMEOUT_MS);

    // Chamado assim que as flags estiverem carregadas (na hora, se já estiverem em cache).
    const unsubscribe = posthog.onFeatureFlags((_flags, _variants, context) => {
      if (context?.errorsLoading) {
        decide('control');
        return;
      }
      // getFeatureFlag também envia o evento de exposição ($feature_flag_called),
      // que é o que diz ao PostHog "esta pessoa entrou no experimento".
      decide(toHeroVariant(posthog.getFeatureFlag(FEATURE_FLAGS.heroImage)));
    });

    return () => {
      finished = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [override, decided]);

  useEffect(() => {
    if (!override && decided) reportHeroVariant(decided);
  }, [override, decided]);

  return override ?? decided;
}
