import type { UseQueryResult } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import type { HeroVariant } from '../../analytics/heroVariant';
import type { Launch } from '../../api/types';
import { hasPreciseTime } from '../../lib/countdown/countdown';
import { formatLaunchDate } from '../../lib/format/format';
import hud from '../../styles/hud.module.css';
import { Countdown } from '../Countdown/Countdown';
import { LaunchDetailsLink } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LoadingState } from '../LoadingState/LoadingState';
import { QueryStatus } from '../QueryStatus/QueryStatus';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './NextLaunchHero.module.css';

interface NextLaunchHeroProps {
  query: UseQueryResult<Launch>;
  variant: HeroVariant | undefined;
}

const TITLE = 'Próximo lançamento';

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
    content = (
      <div className={styles.loading}>
        <LoadingState label="Carregando o próximo lançamento…" />
      </div>
    );
  } else if (variant === 'test') {
    content = <MissionHero launch={launch} />;
  } else {
    content = <ClassicHero launch={launch} />;
  }

  return (
    <section className={`${hud.frame} ${styles.hero}`} aria-label={TITLE} data-variant={variant}>
      {content}
    </section>
  );
}

function Eyebrow({ launch, centered = false }: { launch: Launch; centered?: boolean }) {
  return (
    <div className={`${styles.eyebrowRow} ${centered ? styles.centered : ''}`}>
      <p className={`${hud.label} ${styles.eyebrow}`}>{TITLE}</p>
      {launch.webcastLive && <span className={styles.live}>Ao vivo</span>}
    </div>
  );
}

function LaunchMeta({ launch, centered = false }: { launch: Launch; centered?: boolean }) {
  return (
    <div className={`${styles.meta} ${centered ? styles.centered : ''}`}>
      <StatusBadge status={launch.status} />
      <time dateTime={launch.date}>{formatLaunchDate(launch.date, launch.datePrecision)}</time>
    </div>
  );
}

function ClassicHero({ launch }: { launch: Launch }) {
  return (
    <div className={styles.classic}>
      <div className={styles.info}>
        <Eyebrow launch={launch} />
        <h2 className={styles.name}>{launch.name}</h2>
        <LaunchMeta launch={launch} />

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

function MissionHero({ launch }: { launch: Launch }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = launch.imageUrl && !imageFailed ? launch.imageUrl : null;
  const place = launch.launchPad ? (launch.launchPad.location ?? launch.launchPad.name) : null;

  return (
    <div className={styles.mission}>
      {image && (
        <figure className={styles.missionMedia}>
          <img src={image} alt={`Imagem do lançamento ${launch.name}`} onError={() => setImageFailed(true)} />
          {launch.imageCredit && <figcaption className={styles.credit}>Foto: {launch.imageCredit}</figcaption>}
        </figure>
      )}

      <div className={styles.missionInfo}>
        <Eyebrow launch={launch} centered />
        <h2 className={styles.missionName}>{launch.name}</h2>
        {(launch.rocket || place) && (
          <p className={styles.missionSubtitle}>{[launch.rocket, place].filter(Boolean).join(' · ')}</p>
        )}
        <LaunchMeta launch={launch} centered />

        {hasPreciseTime(launch.datePrecision) && <Countdown date={launch.date} size="large" />}

        <LaunchDetailsLink launch={launch} section="next" label="Acompanhar lançamento" appearance="primary" />
      </div>
    </div>
  );
}
