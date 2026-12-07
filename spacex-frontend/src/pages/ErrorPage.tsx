import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import styles from './MessagePage.module.css';

export function ErrorPage() {
  const error = useRouteError();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Algo deu errado</h1>
      <p className={styles.message}>Um erro inesperado impediu esta página de abrir.</p>
      <a href="/" className={styles.action}>
        Recarregar a página inicial
      </a>
    </main>
  );
}
