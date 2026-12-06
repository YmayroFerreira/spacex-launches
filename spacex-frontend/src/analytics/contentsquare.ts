import { env } from '../config/env';

/**
 * Contentsquare, o novo nome do Hotjar (bônus do desafio): gravações de sessão e mapas de calor.
 *
 * O Hotjar foi incorporado à Contentsquare e não aceita mais contas novas; o cadastro
 * gratuito agora é na Contentsquare, que entrega uma "tag" (um ID de 13 caracteres)
 * no lugar do antigo Site ID numérico do Hotjar.
 *
 * Enquanto o PostHog responde "QUANTOS clicaram", a Contentsquare ajuda a ver "COMO"
 * as pessoas usam a página. Não usamos biblioteca: a tag é um script que a própria
 * Contentsquare hospeda, e os comandos vão para a fila window._uxa.
 * Docs: https://docs.contentsquare.com/en/web/
 */

declare global {
  interface Window {
    /** Fila de comandos da Contentsquare: funciona antes mesmo de o script terminar de carregar. */
    _uxa?: unknown[];
  }
}

let enabled = false;

function commands(): unknown[] {
  window._uxa = window._uxa || [];
  return window._uxa;
}

/** Carrega a tag se houver ID configurado. Sem ID, fica desligada (nada é baixado). */
export function initContentsquare(): boolean {
  const tagId = env.contentsquare.tagId;
  if (!tagId) {
    console.info('[analytics] VITE_CONTENTSQUARE_TAG_ID não configurado: Contentsquare desativado.');
    return false;
  }

  commands();
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://t.contentsquare.net/uxa/${tagId}.js`;
  document.head.appendChild(script);

  enabled = true;
  return true;
}

/**
 * Grava uma "dynamic variable" na sessão. Usado para marcar a variante do teste A/B,
 * o que permite filtrar gravações e mapas de calor por variante no painel.
 */
export function contentsquareVariable(key: string, value: string): void {
  if (!enabled) return;
  commands().push(['trackDynamicVariable', { key, value }]);
}

/**
 * Registra uma troca de página. Numa SPA a troca não recarrega o site, e a tag só conta
 * sozinha a primeira página; sem este aviso, a página inicial e a de detalhes virariam uma só.
 */
export function contentsquarePageview(path: string): void {
  if (!enabled) return;
  commands().push(['trackPageview', path]);
}
