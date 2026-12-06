import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import type { HeroVariant } from '../../analytics/heroVariant';
import type { Launch } from '../../api/types';
import { hasPreciseTime } from '../../lib/countdown/countdown';
import { formatLaunchDate } from '../../lib/format/format';
import hud from '../../styles/hud.module.css';
import { Countdown } from '../Countdown/Countdown';
import { FadeInImage } from '../FadeInImage/FadeInImage';
import { LaunchDetailsLink } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LoadingState } from '../LoadingState/LoadingState';
import { QueryStatus } from '../QueryStatus/QueryStatus';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './NextLaunchHero.module.css';

interface NextLaunchHeroProps {
  query: UseQueryResult<Launch>;
  /** Variante do teste A/B; undefined enquanto não foi decidida. */
  variant: HeroVariant | undefined;
}

const TITLE = 'Próximo lançamento';

/**
 * Destaque do topo da página: o próximo lançamento, com contagem regressiva.
 * É aqui que o teste A/B acontece: a foto do foguete só aparece na variante "test".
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
    content = (
      <div className={styles.skeleton}>
        <LoadingState label="Carregando o próximo lançamento…" />
      </div>
    );
  } else {
    content = <HeroContent launch={launch} showImage={variant === 'test'} />;
  }

  return (
    <section className={`${hud.frame} ${styles.hero}`} aria-label={TITLE} data-variant={variant}>
      {content}
    </section>
  );
}

function HeroContent({ launch, showImage }: { launch: Launch; showImage: boolean }) {
  // Se a imagem falhar ao carregar, some com ela em vez de mostrar um ícone quebrado.
  const [imageFailed, setImageFailed] = useState(false);
  const image = showImage && launch.imageUrl && !imageFailed ? launch.imageUrl : null;

  return (
    <div className={`${styles.layout} ${image ? styles.withImage : styles.withoutImage}`}>
      {image && (
        <figure className={styles.media}>
          <FadeInImage src={image} alt={`Imagem do lançamento ${launch.name}`} onError={() => setImageFailed(true)} />
          {launch.imageCredit && <figcaption className={styles.credit}>Foto: {launch.imageCredit}</figcaption>}
        </figure>
      )}

      <div className={styles.info}>
        <div className={styles.eyebrowRow}>
          <p className={`${hud.label} ${styles.eyebrow}`}>{TITLE}</p>
          {launch.webcastLive && <span className={styles.live}>Ao vivo</span>}
        </div>

        <h2 className={styles.name}>{launch.name}</h2>

        <div className={styles.meta}>
          <StatusBadge status={launch.status} />
          <time dateTime={launch.date}>{formatLaunchDate(launch.date, launch.datePrecision)}</time>
        </div>

        {hasPreciseTime(launch.datePrecision) && <Countdown date={launch.date} />}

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

        <LaunchDetailsLink launch={launch} section="next" />
      </div>
    </div>
  );
}
