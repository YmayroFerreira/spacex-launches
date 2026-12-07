import { Outlet, ScrollRestoration } from 'react-router';
import styles from './App.module.css';
import { SlowFetchNotice } from './components/SlowFetchNotice/SlowFetchNotice';
import { Starfield } from './components/Starfield/Starfield';

/**
 * Molde (layout) comum a todas as páginas. O <Outlet /> é o "buraco" onde o React Router
 * coloca a página da rota atual (inicial, detalhes ou "não encontrada"); o céu estrelado
 * e o rodapé ficam iguais em todas.
 */
export function App() {
  return (
    <div className={styles.page}>
      {/* Fica aqui, e não em cada página: trocar de página não reinicia a animação. */}
      <Starfield />
      {/* Aviso se a espera pela API passar de 6 s (servidor "acordando"). */}
      <SlowFetchNotice />
      {/* Ao abrir uma página nova, rola para o topo; ao VOLTAR, devolve a rolagem de antes. */}
      <ScrollRestoration />
      <Outlet />

      <footer className={styles.footer}>
        Dados:{' '}
        <a href="https://thespacedevs.com/llapi" target="_blank" rel="noreferrer">
          Launch Library 2 (The Space Devs)
        </a>
        , atualizados a cada 10 minutos. Fotos com crédito de seus autores.
      </footer>
    </div>
  );
}
