import type { Launch } from '../../api/types';
import { formatLaunchDate } from '../../lib/format/format';
import hud from '../../styles/hud.module.css';
import { LaunchDetailsLink, type LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './LaunchCard.module.css';

interface LaunchCardProps {
  launch: Launch;
  section: LaunchSection;
}

export function LaunchCard({ launch, section }: LaunchCardProps) {
  return (
    <article className={`${hud.frame} ${styles.card}`}>
      <figure className={styles.media}>
        {launch.thumbnailUrl ? (
          <img src={launch.thumbnailUrl} alt="" loading="lazy" />
        ) : (
          <div className={styles.placeholder} aria-hidden="true" />
        )}
        <div className={styles.badge}>
          <StatusBadge status={launch.status} />
        </div>
        {launch.thumbnailUrl && launch.imageCredit && (
          <figcaption className={styles.credit}>Foto: {launch.imageCredit}</figcaption>
        )}
      </figure>

      <div className={styles.body}>
        <h3 className={styles.name}>{launch.name}</h3>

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
          {launch.launchPad && (
            <>
              <dt>Local</dt>
              <dd>{launch.launchPad.location ?? launch.launchPad.name}</dd>
            </>
          )}
        </dl>

        <LaunchDetailsLink launch={launch} section={section} />
      </div>
    </article>
  );
}
