import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import type { HeroVariant } from '../analytics/heroVariant';
import type { Launch } from '../api/types';
import { hasPreciseTime } from '../lib/countdown';
import { formatLaunchDate } from '../lib/format';
import { Countdown } from './Countdown';
import { LaunchDetails } from './LaunchDetails';
import styles from './NextLaunchHero.module.css';
import { QueryStatus } from './QueryStatus';
import { StatusBadge } from './StatusBadge';

interface NextLaunchHeroProps {
  query: UseQueryResult<Launch>;
  /** Variante do teste A/B; undefined enquanto não foi decidida. */
  variant: HeroVariant | undefined;
}

const TITLE = 'Próximo lançamento';

/**
 * Destaque do topo da página: o próximo lançamento, com contagem regressiva.
 * É aqui que o teste A/B acontece: a imagem do foguete só aparece na variante "test".
 */
export function NextLaunchHero({ query, variant }: NextLaunchHeroProps) {
  const { data: launch, error } = query;

  let content: ReactNode;
  if (!launch && error) {
    content = (
      <div className={styles.message}>
        <QueryStatus isPending={false} error={error} onRetry={() => query.refetch()} />
      </div>
    );
  } else if (!launch || !variant) {
    // Esqueleto enquanto os dados OU a variante não chegaram: assim ninguém vê
    // a versão sem imagem e, um instante depois, a versão com imagem ("flicker").
    content = <div className={styles.skeleton} role="status" aria-label="Carregando…" />;
  } else {
    content = <HeroContent launch={launch} showImage={variant === 'test'} />;
  }

  return (
    <section className={styles.hero} aria-label={TITLE} data-variant={variant}>
      {content}
    </section>
  );
}

function HeroContent({ launch, showImage }: { launch: Launch; showImage: boolean }) {
  // Se a imagem falhar ao carregar, some com ela em vez de mostrar um ícone quebrado.
  const [imageFailed, setImageFailed] = useState(false);
  const image = showImage && launch.imageUrl && !imageFailed ? launch.imageUrl : null;

  return (
    <div className={`${styles.layout} ${image ? styles.withImage : ''}`}>
      {image && (
        <img
          className={styles.image}
          src={image}
          alt={`Imagem do lançamento ${launch.name}`}
          onError={() => setImageFailed(true)}
        />
      )}

      <div className={styles.info}>
        <p className={styles.eyebrow}>{TITLE}</p>

        <div className={styles.titleRow}>
          <h2 className={styles.name}>{launch.name}</h2>
          <StatusBadge status={launch.status} />
          {launch.webcastLive && <span className={styles.live}>Ao vivo</span>}
        </div>

        {hasPreciseTime(launch.datePrecision) && <Countdown date={launch.date} className={styles.countdown} />}

        <time className={styles.date} dateTime={launch.date}>
          {formatLaunchDate(launch.date, launch.datePrecision)}
        </time>

        <dl className={styles.facts}>
          {launch.rocket && (
            <div>
              <dt>Foguete</dt>
              <dd>{launch.rocket}</dd>
            </div>
          )}
          {launch.launchPad && (
            <div>
              <dt>Local</dt>
              <dd>{launch.launchPad.location ?? launch.launchPad.name}</dd>
            </div>
          )}
          {launch.mission?.orbit && (
            <div>
              <dt>Órbita</dt>
              <dd>{launch.mission.orbit}</dd>
            </div>
          )}
        </dl>

        <LaunchDetails launch={launch} section="next" />
      </div>
    </div>
  );
}
