import type { UseQueryResult } from '@tanstack/react-query';
import type { Launch } from '../api/types';
import { LaunchCard } from './LaunchCard';
import type { LaunchSection } from './LaunchDetailsLink';
import { LaunchListSkeleton } from './LaunchListSkeleton';
import { QueryStatus } from './QueryStatus';
import styles from './Section.module.css';

interface FeaturedLaunchProps {
  title: string;
  section: LaunchSection;
  query: UseQueryResult<Launch>;
}

/** Seção com um único lançamento (usada para o último lançamento). */
export function FeaturedLaunch({ title, section, query }: FeaturedLaunchProps) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <QueryStatus
        isPending={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        loading={<LaunchListSkeleton layout="single" count={1} />}
      />
      {query.data && <LaunchCard launch={query.data} section={section} />}
    </section>
  );
}
