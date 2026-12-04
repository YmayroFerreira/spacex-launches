import type { UseQueryResult } from '@tanstack/react-query';
import type { Launch } from '../api/types';
import { LaunchCard } from './LaunchCard';
import { QueryStatus } from './QueryStatus';
import styles from './Section.module.css';

interface FeaturedLaunchProps {
  title: string;
  query: UseQueryResult<Launch>;
}

/** Seção com um único lançamento em destaque (próximo ou último). */
export function FeaturedLaunch({ title, query }: FeaturedLaunchProps) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <QueryStatus isPending={query.isPending} error={query.error} onRetry={() => query.refetch()} />
      {query.data && <LaunchCard launch={query.data} />}
    </section>
  );
}
