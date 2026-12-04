import type { UseQueryResult } from '@tanstack/react-query';
import type { PaginatedLaunches } from '../api/types';
import { LaunchCard } from './LaunchCard';
import type { LaunchSection } from './LaunchDetails';
import { QueryStatus } from './QueryStatus';
import styles from './Section.module.css';

interface LaunchListSectionProps {
  title: string;
  section: LaunchSection;
  query: UseQueryResult<PaginatedLaunches>;
  page: number;
  onPageChange: (page: number) => void;
}

/** Seção com uma lista paginada de lançamentos. A página atual fica com o componente pai. */
export function LaunchListSection({ title, section, query, page, onPageChange }: LaunchListSectionProps) {
  const pagination = query.data?.pagination;

  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <QueryStatus isPending={query.isPending} error={query.error} onRetry={() => query.refetch()} />

      {query.data && (
        // Enquanto a próxima página carrega, a atual fica esmaecida (placeholderData).
        <ul className={styles.list} aria-busy={query.isPlaceholderData}>
          {query.data.data.map((launch) => (
            <li key={launch.id}>
              <LaunchCard launch={launch} section={section} />
            </li>
          ))}
        </ul>
      )}

      {pagination && pagination.totalPages > 1 && (
        <nav className={styles.pagination} aria-label={`Paginação de ${title}`}>
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={!pagination.hasPreviousPage}>
            Anterior
          </button>
          <span>
            Página {pagination.page} de {pagination.totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={!pagination.hasNextPage || query.isPlaceholderData}
          >
            Próxima
          </button>
        </nav>
      )}
    </section>
  );
}
