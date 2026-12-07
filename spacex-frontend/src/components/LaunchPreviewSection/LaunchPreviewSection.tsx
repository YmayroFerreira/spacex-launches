import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { PaginatedLaunches } from '../../api/types';
import styles from '../../styles/section.module.css';
import type { LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LaunchList, type LaunchListLayout } from '../LaunchList/LaunchList';
import { QueryStatus } from '../QueryStatus/QueryStatus';

export const PREVIEW_SIZE = 5;

interface LaunchPreviewSectionProps {
  title: string;
  subtitle?: string;
  section: LaunchSection;
  layout: LaunchListLayout;
  query: UseQueryResult<PaginatedLaunches>;
  seeAllTo: string;
}

export function LaunchPreviewSection({ title, subtitle, section, layout, query, seeAllTo }: LaunchPreviewSectionProps) {
  const total = query.data?.pagination.total;

  return (
    <section className={styles.section} aria-label={title}>
      <header className={styles.headerRow}>
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        <Link to={seeAllTo} className={styles.seeAll} aria-label={`Ver todos os ${title.toLowerCase()}`}>
          Ver todos{total !== undefined && ` (${total})`} <span aria-hidden="true">›</span>
        </Link>
      </header>

      <QueryStatus isPending={query.isPending} error={query.error} onRetry={() => query.refetch()} />
      {query.data && <LaunchList launches={query.data.data.slice(0, PREVIEW_SIZE)} layout={layout} section={section} />}
    </section>
  );
}
