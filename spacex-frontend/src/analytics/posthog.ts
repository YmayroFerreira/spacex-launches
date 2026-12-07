import posthog from 'posthog-js';
import { env } from '../config/env';

export const FEATURE_FLAGS = {
  heroLayout: 'hero-layout',
} as const;

export const EVENTS = {
  launchDetailsClicked: 'launch_details_clicked',
} as const;

type EventName = (typeof EVENTS)[keyof typeof EVENTS];

let enabled = false;

export function initAnalytics(): boolean {
  if (!env.posthog.key) {
    console.info('[analytics] VITE_POSTHOG_KEY não configurada: PostHog desativado.');
    return false;
  }

  posthog.init(env.posthog.key, {
    api_host: env.posthog.host,
    defaults: '2025-11-30',
  });
  enabled = true;
  return true;
}

export function isAnalyticsEnabled(): boolean {
  return enabled;
}

export function track(event: EventName, properties?: Record<string, unknown>): void {
  if (!enabled) return;
  posthog.capture(event, properties);
}

export function registerProperties(properties: Record<string, unknown>): void {
  if (!enabled) return;
  posthog.register(properties);
}

export { posthog };
