import type { Launch } from '../../api/types';
import { getStatusDisplay } from '../../lib/status/status';
import styles from './StatusBadge.module.css';

/**
 * Selo com o status do lançamento em português: um ponto colorido + o rótulo.
 * O texto original da LL2 aparece ao passar o mouse. A cor nunca é a única pista:
 * o rótulo escrito diz a mesma coisa (importante para quem não distingue cores).
 */
export function StatusBadge({ status }: { status: Launch['status'] }) {
  const { label, tone } = getStatusDisplay(status);
  return (
    <span className={`${styles.badge} ${styles[tone]}`} title={status.description ?? status.name}>
      <span className={styles.dot} aria-hidden="true" />
      {label}
    </span>
  );
}
