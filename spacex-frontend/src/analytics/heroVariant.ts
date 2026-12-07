import { useEffect, useState } from 'react';
import { contentsquareVariable } from './contentsquare';
import { FEATURE_FLAGS, isAnalyticsEnabled, posthog, registerProperties } from './posthog';

/**
 * Teste A/B do destaque (hero).
 *
 * - control: o destaque clássico (painel à esquerda, ficha técnica e um link discreto "Ver detalhes").
 * - test:    o destaque redesenhado em "modo missão" (foto do foguete ao fundo, tudo centralizado,
 *            contagem regressiva gigante e um botão laranja grande "Acompanhar lançamento").
 *
 * Hipótese: um destaque mais imersivo, com uma chamada para ação clara, aumenta os
 * cliques para abrir o lançamento (evento launch_details_clicked).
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
 * PostHog/Contentsquare, para não sujar o resultado do experimento.
 */
export function readVariantOverride(search: string): HeroVariant | undefined {
  const value = new URLSearchParams(search).get('ab');
  return value === 'test' || value === 'control' ? value : undefined;
}

/** Grava a variante que a pessoa REALMENTE viu, no PostHog e na Contentsquare. */
function reportHeroVariant(variant: HeroVariant): void {
  registerProperties({ hero_variant_shown: variant });
  contentsquareVariable('hero_variant', variant);
}

/**
 * Variante já decidida NESTA VISITA (até a aba ser recarregada).
 *
 * Fica no módulo, e não num useState, porque a página inicial é desmontada ao abrir
 * os detalhes de um lançamento. Com useState, ao voltar a variante seria decidida de
 * novo: o destaque mostraria "Carregando…" outra vez, a exposição seria reenviada e um
 * ?ab=test seria perdido se a URL de volta não o tivesse.
 */
let visitVariant: { variant: HeroVariant; forced: boolean } | undefined;

/** Só para os testes: cada teste começa como uma visita nova. */
export function forgetHeroVariant(): void {
  visitVariant = undefined;
}

/** Variante inicial: a já lembrada, a forçada pela URL, ou controle se o PostHog estiver desligado. */
function initialVariant(): HeroVariant | undefined {
  if (visitVariant) return visitVariant.variant;

  const override = readVariantOverride(window.location.search);
  if (override) {
    // forced: true = não é reportada (não entra no resultado do experimento).
    visitVariant = { variant: override, forced: true };
    return override;
  }
  return isAnalyticsEnabled() ? undefined : 'control';
}

/**
 * Devolve a variante do teste A/B, ou undefined enquanto ela ainda não foi decidida
 * (nesse intervalo o destaque mostra "Carregando…", para não "piscar" a versão errada).
 *
 * Depois de decidida, a variante não muda mais durante a visita.
 */
export function useHeroVariant(): HeroVariant | undefined {
  // Inicializador "preguiçoso": roda só na primeira renderização.
  const [variant, setVariant] = useState(initialVariant);

  // Pergunta ao PostHog a variante desta pessoa.
  useEffect(() => {
    if (variant) return;

    let finished = false;
    const decide = (decided: HeroVariant) => {
      if (finished) return;
      finished = true;
      setVariant(decided);
    };

    const timer = setTimeout(() => decide('control'), HERO_VARIANT_TIMEOUT_MS);

    // Chamado assim que as flags estiverem carregadas (na hora, se já estiverem em cache).
    const unsubscribe = posthog.onFeatureFlags((_flags, _variants, context) => {
      if (context?.errorsLoading) {
        decide('control');
        return;
      }
      // getFeatureFlag também envia o evento de exposição ($feature_flag_called, que os
      // experimentos novos do PostHog registram como $experiment_exposure): é o que diz
      // ao PostHog "esta pessoa entrou no experimento".
      decide(toHeroVariant(posthog.getFeatureFlag(FEATURE_FLAGS.heroLayout)));
    });

    return () => {
      finished = true;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [variant]);

  // Primeira decisão da visita: lembra e reporta (uma vez só, mesmo voltando à página).
  useEffect(() => {
    if (variant && !visitVariant) {
      visitVariant = { variant, forced: false };
      reportHeroVariant(variant);
    }
  }, [variant]);

  return variant;
}
