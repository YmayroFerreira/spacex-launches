import posthog from 'posthog-js';
import { env } from '../config/env';

/**
 * Ponto único de contato com o PostHog.
 * Os componentes usam track() e as constantes abaixo, nunca o posthog direto:
 * trocar de ferramenta de analytics mexeria só na pasta analytics/.
 */

/** Nomes das feature flags (definidas no painel do PostHog). */
export const FEATURE_FLAGS = {
  /** Teste A/B: destaque clássico (control) ou redesenhado em "modo missão" (test). */
  heroLayout: 'hero-layout',
} as const;

/** Nomes dos eventos enviados ao PostHog. */
export const EVENTS = {
  /** Métrica de conversão do teste A/B: alguém abriu os detalhes de um lançamento. */
  launchDetailsClicked: 'launch_details_clicked',
} as const;

type EventName = (typeof EVENTS)[keyof typeof EVENTS];

let enabled = false;

/** Inicializa o PostHog se houver chave configurada. Sem chave, tudo vira "não faz nada". */
export function initAnalytics(): boolean {
  if (!env.posthog.key) {
    console.info('[analytics] VITE_POSTHOG_KEY não configurada: PostHog desativado.');
    return false;
  }

  posthog.init(env.posthog.key, {
    api_host: env.posthog.host,
    // Fixa o conjunto de comportamentos padrão do SDK nesta data, para uma
    // atualização da biblioteca não mudar o comportamento sem aviso.
    defaults: '2025-11-30',
  });
  enabled = true;
  return true;
}

/** O PostHog está ligado? (falso sem chave, e nos testes) */
export function isAnalyticsEnabled(): boolean {
  return enabled;
}

/** Envia um evento ao PostHog (ou não faz nada, se ele estiver desativado). */
export function track(event: EventName, properties?: Record<string, unknown>): void {
  if (!enabled) return;
  posthog.capture(event, properties);
}

/**
 * Anexa propriedades a TODOS os eventos seguintes ("super properties").
 * Usado para gravar a variante que a pessoa realmente viu.
 */
export function registerProperties(properties: Record<string, unknown>): void {
  if (!enabled) return;
  posthog.register(properties);
}

export { posthog };
