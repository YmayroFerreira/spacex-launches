import { Link } from 'react-router';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { paths } from '../lib/paths/paths';
import styles from './MessagePage.module.css';

interface NotFoundPageProps {
  title?: string;
  message?: string;
}

/**
 * "Não encontrado": endereço que não existe no app (rota "*") ou lançamento que a API
 * não conhece (a página de detalhes usa este mesmo componente, com outro texto).
 */
export function NotFoundPage({
  title = 'Página não encontrada',
  message = 'Este endereço não leva a nenhuma página do site.',
}: NotFoundPageProps) {
  useDocumentTitle(title);

  return (
    <main className={styles.page}>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.message}>{message}</p>
      <Link to={paths.home} className={styles.action}>
        Ver os lançamentos
      </Link>
    </main>
  );
}
