import type { UseQueryResult } from '@tanstack/react-query';
import type { PaginatedLaunches } from '../api/types';
import { LaunchCard } from './LaunchCard';
import type { LaunchSection } from './LaunchDetailsLink';
import { LaunchTimeline } from './LaunchTimeline';
import { QueryStatus } from './QueryStatus';
import styles from './Section.module.css';

interface LaunchListSectionProps {
  title: string;
  /** Frase curta abaixo do título. */
  subtitle?: string;
  section: LaunchSection;
  /** 'timeline' = linha do tempo por mês (próximos); 'grid' = grade de cards com foto (passados). */
  layout: 'timeline' | 'grid';
  query: UseQueryResult<PaginatedLaunches>;
  page: number;
  onPageChange: (page: number) => void;
}

/** Seção com uma lista paginada de lançamentos. A página atual fica com o componente pai. */
export function LaunchListSection({
  title,
  subtitle,
  section,
  layout,
  query,
  page,
  onPageChange,
}: LaunchListSectionProps) {
  const pagination = query.data?.pagination;

  return (
    <section className={styles.section} aria-label={title}>
      <header className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </header>

      <QueryStatus isPending={query.isPending} error={query.error} onRetry={() => query.refetch()} />

      {query.data && (
        // Enquanto a próxima página carrega, a atual fica esmaecida (placeholderData).
        <div className={styles.content} aria-busy={query.isPlaceholderData}>
          {layout === 'timeline' ? (
            <LaunchTimeline launches={query.data.data} />
          ) : (
            <ul className={styles.grid}>
              {query.data.data.map((launch) => (
                <li key={launch.id}>
                  <LaunchCard launch={launch} section={section} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className={styles.pagination} aria-label={`Paginação de ${title}`}>
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={!pagination.hasPreviousPage}>
            <span aria-hidden="true">‹</span> Anterior
          </button>
          <span className={styles.pageInfo}>
            Página {pagination.page} de {pagination.totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={!pagination.hasNextPage || query.isPlaceholderData}
          >
            Próxima <span aria-hidden="true">›</span>
          </button>
        </nav>
      )}
    </section>
  );
}
