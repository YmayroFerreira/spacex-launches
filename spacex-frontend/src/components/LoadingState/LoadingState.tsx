import { Spinner } from '../Spinner/Spinner';
import styles from './LoadingState.module.css';

/**
 * "Carregando…" com o indicador girando.
 * role="status": o leitor de tela anuncia o texto sem interromper a pessoa.
 * (O aviso de demora é global, no FetchingIndicator, para não se repetir em cada seção.)
 */
export function LoadingState({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className={styles.loading}>
      <Spinner />
      <span className={styles.label}>{label}</span>
    </div>
  );
}
