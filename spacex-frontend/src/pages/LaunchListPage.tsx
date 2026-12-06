import { Link, Navigate } from 'react-router';
import type { LaunchSection } from '../components/LaunchDetailsLink/LaunchDetailsLink';
import { LaunchList, type LaunchListLayout } from '../components/LaunchList/LaunchList';
import { LaunchListSkeleton } from '../components/LaunchListSkeleton/LaunchListSkeleton';
import { Pagination } from '../components/Pagination/Pagination';
import { QueryStatus } from '../components/QueryStatus/QueryStatus';
import { Spinner } from '../components/Spinner/Spinner';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { type LaunchListKind, useLaunchList } from '../hooks/useLaunches';
import { usePageParam } from '../hooks/usePageParam';
import { paths } from '../lib/paths/paths';
import sectionStyles from '../styles/section.module.css';
import styles from './LaunchListPage.module.css';

/** O que muda entre a página de próximos e a de passados. */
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

/**
 * Página "Ver todos" de uma lista (/proximos ou /passados), paginada pela URL:
 * /proximos?pagina=3 abre direto na página 3, então o link compartilhado mostra
 * exatamente o que a pessoa estava vendo.
 */
export function LaunchListPage({ kind }: { kind: LaunchListKind }) {
  const { title, subtitle, layout, section } = LISTS[kind];
  const { page, linkTo } = usePageParam();
  const query = useLaunchList(kind, page);
  const { data } = query;

  useDocumentTitle(page > 1 ? `${title} (página ${page})` : title);

  // Link com uma página que não existe mais (ex.: ?pagina=99 com 14 páginas): vai para a última.
  // replace: o endereço inválido não fica no histórico (o "voltar" não cai nele de novo).
  // Só com dados desta página (não os da anterior, que ficam na tela enquanto a nova carrega).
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
        {/* Trocando de página: a lista anterior fica esmaecida e este aviso aparece até a nova chegar. */}
        {query.isPlaceholderData && (
          <p role="status" className={styles.changing}>
            <Spinner size="small" /> Carregando a página {page}…
          </p>
        )}
      </header>

      <QueryStatus
        isPending={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
        loading={<LaunchListSkeleton layout={layout} count={10} />}
      />

      {data && (
        // Enquanto a próxima página carrega, a atual fica esmaecida (placeholderData).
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
