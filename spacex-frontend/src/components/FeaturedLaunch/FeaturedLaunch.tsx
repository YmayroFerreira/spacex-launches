import type { UseQueryResult } from '@tanstack/react-query';
import type { Launch } from '../../api/types';
import styles from '../../styles/section.module.css';
import { LaunchCard } from '../LaunchCard/LaunchCard';
import type { LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LaunchListSkeleton } from '../LaunchListSkeleton/LaunchListSkeleton';
import { QueryStatus } from '../QueryStatus/QueryStatus';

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
