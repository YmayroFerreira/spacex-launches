import type { Launch } from '../api/types';
import { formatLaunchDate } from '../lib/format';
import styles from './LaunchCard.module.css';

interface LaunchCardProps {
  launch: Launch;
}

/** Card com os dados principais de um lançamento. Só exibe: não busca dados. */
export function LaunchCard({ launch }: LaunchCardProps) {
  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <h3 className={styles.name}>{launch.name}</h3>
        <span className={styles.status} title={launch.status.description ?? undefined}>
          {launch.status.abbrev}
        </span>
      </header>

      <time className={styles.date} dateTime={launch.date}>
        {formatLaunchDate(launch.date, launch.datePrecision)}
      </time>

      <dl className={styles.details}>
        {launch.rocket && (
          <>
            <dt>Foguete</dt>
            <dd>{launch.rocket}</dd>
          </>
        )}
        {launch.mission?.orbit && (
          <>
            <dt>Órbita</dt>
            <dd>{launch.mission.orbit}</dd>
          </>
        )}
        {launch.launchPad && (
          <>
            <dt>Local</dt>
            <dd>{launch.launchPad.location ?? launch.launchPad.name}</dd>
          </>
        )}
      </dl>
    </article>
  );
}
