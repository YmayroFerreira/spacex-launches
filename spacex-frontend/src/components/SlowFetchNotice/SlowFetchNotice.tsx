import { useIsFetching } from '@tanstack/react-query';
import { useDelay } from '../../hooks/useDelay';
import styles from './SlowFetchNotice.module.css';

export const SLOW_FETCH_MS = 6000;

export function SlowFetchNotice() {
  const fetching = useIsFetching() > 0;
  return fetching ? <WhileFetching /> : null;
}

function WhileFetching() {
  const slow = useDelay(SLOW_FETCH_MS);
  if (!slow) return null;

  return (
    <div role="status" className={styles.notice}>
      Está demorando mais que o normal: o servidor estava em repouso e está ligando de novo. Isso pode levar até 1
      minuto.
    </div>
  );
}
