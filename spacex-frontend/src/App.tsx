import { Outlet, ScrollRestoration } from 'react-router';
import styles from './App.module.css';
import { SlowFetchNotice } from './components/SlowFetchNotice/SlowFetchNotice';
import { Starfield } from './components/Starfield/Starfield';

export function App() {
  return (
    <div className={styles.page}>
      <Starfield />
      <SlowFetchNotice />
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
