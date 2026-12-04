import type { Launch } from '../api/types';
import { getStatusDisplay } from '../lib/status';
import styles from './StatusBadge.module.css';

/** Selo colorido com o status do lançamento em português. O texto original da LL2 aparece ao passar o mouse. */
export function StatusBadge({ status }: { status: Launch['status'] }) {
  const { label, tone } = getStatusDisplay(status);
  return (
    <span className={`${styles.badge} ${styles[tone]}`} title={status.description ?? status.name}>
      {label}
    </span>
  );
}
