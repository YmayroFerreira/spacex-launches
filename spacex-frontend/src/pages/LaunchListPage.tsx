import { Link, Navigate } from 'react-router';
import type { LaunchSection } from '../components/LaunchDetailsLink/LaunchDetailsLink';
import { LaunchList, type LaunchListLayout } from '../components/LaunchList/LaunchList';
import { Pagination } from '../components/Pagination/Pagination';
import { QueryStatus } from '../components/QueryStatus/QueryStatus';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { type LaunchListKind, useLaunchList } from '../hooks/useLaunches';
import { usePageParam } from '../hooks/usePageParam';
import { paths } from '../lib/paths/paths';
import sectionStyles from '../styles/section.module.css';
import styles from './LaunchListPage.module.css';

const LISTS: Record<
  LaunchListKind,
  { title: string; subtitle: string; layout: LaunchListLayout; section: LaunchSection }
> = {
  upcoming: {
    title: 'Próximos lançamentos',
    subtitle: 'Em ordem de data, agrupados por mês.',
    layout: 'timeline',
    section: 'upcoming_page',
  },
  past: {
    title: 'Lançamentos passados',
    subtitle: 'Do mais recente para o mais antigo.',
    layout: 'grid',
    section: 'past_page',
  },
};

export function LaunchListPage({ kind }: { kind: LaunchListKind }) {
  const { title, subtitle, layout, section } = LISTS[kind];
  const { page, linkTo } = usePageParam();
  const query = useLaunchList(kind, page);
  const { data } = query;

  useDocumentTitle(page > 1 ? `${title} (página ${page})` : title);

  const totalPages = data?.pagination.totalPages ?? 0;
  if (data && !query.isPlaceholderData && totalPages > 0 && page > totalPages) {
    return <Navigate to={linkTo(totalPages)} replace />;
  }

  return (
    <main className={styles.page}>
      <Link to={paths.home} className={styles.back}>
        <span aria-hidden="true">‹</span> Início
      </Link>

      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lead}>
          {subtitle}
          {data && ` ${data.pagination.total} no total · página ${page} de ${Math.max(totalPages, 1)}.`}
        </p>
        {query.isPlaceholderData && (
          <p role="status" className={styles.changing}>
            Carregando a página {page}…
          </p>
        )}
      </header>

      <QueryStatus isPending={query.isPending} error={query.error} onRetry={() => query.refetch()} />

      {data && (
        <div className={sectionStyles.content} aria-busy={query.isPlaceholderData}>
          <LaunchList launches={data.data} layout={layout} section={section} />
        </div>
      )}

      {data && (
        <Pagination page={page} totalPages={totalPages} linkTo={linkTo} label={`Paginação de ${title.toLowerCase()}`} />
      )}
    </main>
  );
}
