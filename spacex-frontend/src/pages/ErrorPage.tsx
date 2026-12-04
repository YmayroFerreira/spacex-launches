import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import styles from './MessagePage.module.css';

/**
 * Rede de segurança: aparece se um componente "quebrar" ao renderizar (um bug).
 * Sem ela, o React Router mostraria a própria tela de erro, em inglês e feita para devs.
 */
export function ErrorPage() {
  const error = useRouteError();

  useEffect(() => {
    // Mantém o erro no console, para quem estiver investigando.
    console.error(error);
  }, [error]);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Algo deu errado</h1>
      <p className={styles.message}>Um erro inesperado impediu esta página de abrir.</p>
      {/* <a> comum, e não <Link>: recarrega o site inteiro e começa do zero. */}
      <a href="/" className={styles.action}>
        Recarregar a página inicial
      </a>
    </main>
  );
}
