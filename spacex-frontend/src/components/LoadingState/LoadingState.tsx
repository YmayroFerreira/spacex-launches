import styles from './LoadingState.module.css';

/**
 * Texto de "Carregando…" de uma seção.
 * role="status": o leitor de tela anuncia o texto sem interromper a pessoa.
 * (O aviso de demora é global, no SlowFetchNotice, para não se repetir em cada seção.)
 */
export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return (
    <p role="status" className={styles.loading}>
      {label}
    </p>
  );
}
