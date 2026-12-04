import Hotjar from '@hotjar/browser';
import { env } from '../config/env';

/**
 * Hotjar (bônus do desafio): gravações de sessão e mapas de calor.
 *
 * Enquanto o PostHog responde "QUANTOS clicaram", o Hotjar ajuda a ver "COMO"
 * as pessoas usam a página. Não precisa de nada além do init: ele grava sozinho.
 */

/** Versão do script do Hotjar exigida pela biblioteca (a atual é a 6). */
const HOTJAR_SCRIPT_VERSION = 6;

let enabled = false;

/** Inicializa o Hotjar se houver Site ID configurado. Sem ID, fica desligado. */
export function initHotjar(): boolean {
  const siteId = env.hotjar.siteId;
  if (!siteId) {
    console.info('[analytics] VITE_HOTJAR_ID não configurado: Hotjar desativado.');
    return false;
  }

  enabled = Hotjar.init(siteId, HOTJAR_SCRIPT_VERSION, { debug: import.meta.env.DEV });
  return enabled;
}

/**
 * Registra um evento no Hotjar. Usado para marcar a variante do teste A/B,
 * o que permite filtrar as gravações por variante no painel.
 */
export function hotjarEvent(name: string): void {
  if (!enabled) return;
  Hotjar.event(name);
}

/**
 * Avisa o Hotjar que a página mudou. Numa SPA a troca de página não recarrega o site,
 * então sem este aviso o Hotjar juntaria a página inicial e a de detalhes numa só.
 */
export function hotjarStateChange(path: string): void {
  if (!enabled) return;
  Hotjar.stateChange(path);
}
