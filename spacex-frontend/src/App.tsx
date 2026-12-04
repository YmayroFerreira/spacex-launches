import { useState } from 'react';
import styles from './App.module.css';
import { useHeroImageVariant } from './analytics/heroVariant';
import { FeaturedLaunch } from './components/FeaturedLaunch';
import { LaunchListSection } from './components/LaunchListSection';
import { NextLaunchHero } from './components/NextLaunchHero';
import { useLatestLaunch, useNextLaunch, usePastLaunches, useUpcomingLaunches } from './hooks/useLaunches';

/** Página única com as 4 informações pedidas no desafio. */
export function App() {
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [pastPage, setPastPage] = useState(1);

  const nextLaunch = useNextLaunch();
  const latestLaunch = useLatestLaunch();
  const upcoming = useUpcomingLaunches(upcomingPage);
  const past = usePastLaunches(pastPage);
  const heroVariant = useHeroImageVariant();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Lançamentos da SpaceX</h1>
        <p>Próximos voos, o mais recente e o histórico completo.</p>
      </header>

      <main className={styles.main}>
        <div className={styles.top}>
          <NextLaunchHero query={nextLaunch} variant={heroVariant} />
          <FeaturedLaunch title="Último lançamento" section="latest" query={latestLaunch} />
        </div>

        <LaunchListSection
          title="Próximos lançamentos"
          section="upcoming"
          query={upcoming}
          page={upcomingPage}
          onPageChange={setUpcomingPage}
        />
        <LaunchListSection
          title="Lançamentos passados"
          section="past"
          query={past}
          page={pastPage}
          onPageChange={setPastPage}
        />
      </main>

      <footer className={styles.footer}>
        Dados:{' '}
        <a href="https://thespacedevs.com/llapi" target="_blank" rel="noreferrer">
          Launch Library 2 (The Space Devs)
        </a>
        , atualizados a cada 10 minutos.
      </footer>
    </div>
  );
}
