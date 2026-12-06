import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { PaginatedLaunches } from '../../api/types';
import styles from '../../styles/section.module.css';
import type { LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LaunchList, type LaunchListLayout } from '../LaunchList/LaunchList';
import { LaunchListSkeleton } from '../LaunchListSkeleton/LaunchListSkeleton';
import { QueryStatus } from '../QueryStatus/QueryStatus';

/** Quantos lançamentos a prévia mostra na página inicial. */
export const PREVIEW_SIZE = 5;

interface LaunchPreviewSectionProps {
  title: string;
  subtitle?: string;
  section: LaunchSection;
  layout: LaunchListLayout;
  /** A 1ª página da lista (10 itens, tamanho fixo do backend); a prévia mostra só os 5 primeiros. */
  query: UseQueryResult<PaginatedLaunches>;
  /** Endereço da página com a lista completa. */
  seeAllTo: string;
}

/**
 * Seção da página inicial com os primeiros lançamentos de uma lista e o link "Ver todos".
 *
 * Por que cortar no navegador (slice) em vez de pedir 5 à API? O tamanho da página é fixo
 * no backend (10), para proteger a cota da LL2. A 1ª página já é buscada de qualquer jeito
 * (o /launches/next sai dela), então a prévia não custa nenhuma chamada a mais, e a página
 * "Ver todos" abre a 1ª página na hora, do cache.
 */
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

      <QueryStatus
        isPending={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        loading={<LaunchListSkeleton layout={layout} count={PREVIEW_SIZE} />}
      />
      {query.data && <LaunchList launches={query.data.data.slice(0, PREVIEW_SIZE)} layout={layout} section={section} />}
    </section>
  );
}
