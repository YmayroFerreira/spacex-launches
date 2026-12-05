import styles from './Spinner.module.css';

/**
 * Indicador de carregamento no tema HUD: um anel girando com um "satélite" (ponto laranja)
 * em órbita. Só CSS. É decorativo (aria-hidden): quem anuncia o carregamento para o leitor
 * de tela é o texto ao lado, num role="status".
 */
export function Spinner({ size = 'medium' }: { size?: 'small' | 'medium' }) {
  return <span className={`${styles.spinner} ${styles[size]}`} aria-hidden="true" />;
}
