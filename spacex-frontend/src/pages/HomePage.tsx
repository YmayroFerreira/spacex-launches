import { useHeroImageVariant } from '../analytics/heroVariant';
import { FeaturedLaunch } from '../components/FeaturedLaunch/FeaturedLaunch';
import { LaunchPreviewSection } from '../components/LaunchPreviewSection/LaunchPreviewSection';
import { NextLaunchHero } from '../components/NextLaunchHero/NextLaunchHero';
import { StatsBar } from '../components/StatsBar/StatsBar';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLatestLaunch, useLaunchList, useNextLaunch } from '../hooks/useLaunches';
import { paths } from '../lib/paths/paths';
import styles from './HomePage.module.css';

/**
 * Página inicial (/): as 4 informações pedidas no desafio.
 * As duas listas aparecem como prévia (os 5 primeiros); a lista completa, paginada,
 * fica nas páginas "Ver todos" (/proximos e /passados).
 */
export function HomePage() {
  useDocumentTitle();

  const nextLaunch = useNextLaunch();
  const latestLaunch = useLatestLaunch();
  // Sempre a 1ª página: é a mesma entrada de cache do /launches/next e das páginas "Ver todos".
  const upcoming = useLaunchList('upcoming', 1);
  const past = useLaunchList('past', 1);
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

        <LaunchPreviewSection
          title="Próximos lançamentos"
          subtitle="Os 5 próximos, em ordem de data."
          section="upcoming"
          layout="timeline"
          query={upcoming}
          seeAllTo={paths.upcoming}
        />
        <LaunchPreviewSection
          title="Lançamentos passados"
          subtitle="Os 5 mais recentes."
          section="past"
          layout="grid"
          query={past}
          seeAllTo={paths.past}
        />
      </main>
    </>
  );
}
