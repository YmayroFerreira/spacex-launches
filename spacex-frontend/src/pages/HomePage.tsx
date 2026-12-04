import { useHeroImageVariant } from '../analytics/heroVariant';
import { FeaturedLaunch } from '../components/FeaturedLaunch';
import { LaunchListSection } from '../components/LaunchListSection';
import { NextLaunchHero } from '../components/NextLaunchHero';
import { StatsBar } from '../components/StatsBar';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLatestLaunch, useNextLaunch, usePastLaunches, useUpcomingLaunches } from '../hooks/useLaunches';
import { usePageParam } from '../hooks/usePageParam';
import styles from './HomePage.module.css';

/** Página inicial (/): as 4 informações pedidas no desafio. */
export function HomePage() {
  useDocumentTitle();

  // Página de cada lista na URL: ?proximos=2&passados=3 (ver usePageParam).
  const [upcomingPage, setUpcomingPage] = usePageParam('proximos');
  const [pastPage, setPastPage] = usePageParam('passados');

  const nextLaunch = useNextLaunch();
  const latestLaunch = useLatestLaunch();
  const upcoming = useUpcomingLaunches(upcomingPage);
  const past = usePastLaunches(pastPage);
  const heroVariant = useHeroImageVariant();

  return (
    <>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Painel de lançamentos</p>
          <h1 className={styles.title}>Lançamentos da SpaceX</h1>
          <p className={styles.lead}>Próximos voos, o mais recente e o histórico completo.</p>
        </div>
        <StatsBar upcomingTotal={upcoming.data?.pagination.total} pastTotal={past.data?.pagination.total} />
      </header>

      <main className={styles.main}>
        <div className={styles.top}>
          <NextLaunchHero query={nextLaunch} variant={heroVariant} />
          <FeaturedLaunch title="Último lançamento" section="latest" query={latestLaunch} />
        </div>

        <LaunchListSection
          title="Próximos lançamentos"
          subtitle="Em ordem de data, agrupados por mês."
          section="upcoming"
          layout="timeline"
          query={upcoming}
          page={upcomingPage}
          onPageChange={setUpcomingPage}
        />
        <LaunchListSection
          title="Lançamentos passados"
          subtitle="Do mais recente para o mais antigo."
          section="past"
          layout="grid"
          query={past}
          page={pastPage}
          onPageChange={setPastPage}
        />
      </main>
    </>
  );
}
