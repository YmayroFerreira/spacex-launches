import { useState } from 'react';
import styles from './App.module.css';
import { FeaturedLaunch } from './components/FeaturedLaunch';
import { LaunchListSection } from './components/LaunchListSection';
import { useLatestLaunch, useNextLaunch, usePastLaunches, useUpcomingLaunches } from './hooks/useLaunches';

/** Página única com as 4 informações pedidas no desafio. */
export function App() {
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [pastPage, setPastPage] = useState(1);

  const nextLaunch = useNextLaunch();
  const latestLaunch = useLatestLaunch();
  const upcoming = useUpcomingLaunches(upcomingPage);
  const past = usePastLaunches(pastPage);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Lançamentos da SpaceX</h1>
        <p>Dados da Launch Library 2</p>
      </header>

      <main className={styles.main}>
        <div className={styles.featured}>
          <FeaturedLaunch title="Próximo lançamento" query={nextLaunch} />
          <FeaturedLaunch title="Último lançamento" query={latestLaunch} />
        </div>

        <LaunchListSection
          title="Próximos lançamentos"
          query={upcoming}
          page={upcomingPage}
          onPageChange={setUpcomingPage}
        />
        <LaunchListSection title="Lançamentos passados" query={past} page={pastPage} onPageChange={setPastPage} />
      </main>
    </div>
  );
}
