import styles from './LoadingState.module.css';

export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return (
    <p role="status" className={styles.loading}>
      {label}
    </p>
  );
}
