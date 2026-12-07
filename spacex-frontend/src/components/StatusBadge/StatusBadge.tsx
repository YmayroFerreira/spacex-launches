import type { Launch } from '../../api/types';
import { getStatusDisplay } from '../../lib/status/status';
import styles from './StatusBadge.module.css';

export function StatusBadge({ status }: { status: Launch['status'] }) {
  const { label, tone } = getStatusDisplay(status);
  return (
    <span className={`${styles.badge} ${styles[tone]}`} title={status.description ?? status.name}>
      <span className={styles.dot} aria-hidden="true" />
      {label}
    </span>
  );
}
