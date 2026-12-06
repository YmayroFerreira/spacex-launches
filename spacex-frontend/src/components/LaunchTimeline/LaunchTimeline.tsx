import type { Launch } from '../../api/types';
import { formatDayBadge, formatLaunchDate } from '../../lib/format/format';
import { groupByPeriod } from '../../lib/timeline/timeline';
import hud from '../../styles/hud.module.css';
import { FadeInImage } from '../FadeInImage/FadeInImage';
import { LaunchDetailsLink, type LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './LaunchTimeline.module.css';

/**
 * Linha do tempo dos próximos lançamentos, agrupada por mês.
 * Cada item tem um "calendário" com o dia (ou "a definir"), os dados principais e o "Ver detalhes".
 */
interface LaunchTimelineProps {
  launches: Launch[];
  /** Onde a linha do tempo está (vai no evento do "Ver detalhes"). */
  section: LaunchSection;
}

export function LaunchTimeline({ launches, section }: LaunchTimelineProps) {
  return (
    <ol className={styles.timeline}>
      {groupByPeriod(launches).map((group) => (
        <li key={group.key} className={styles.group}>
          <h3 className={styles.month}>{group.label}</h3>
          <ol className={styles.items}>
            {group.launches.map((launch) => (
              <li key={launch.id}>
                <TimelineItem launch={launch} section={section} />
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function TimelineItem({ launch, section }: { launch: Launch; section: LaunchSection }) {
  const day = formatDayBadge(launch.date, launch.datePrecision);

  return (
    <article className={`${hud.frame} ${styles.item}`}>
      <time className={styles.day} dateTime={launch.date}>
        {day ? (
          <>
            <span className={styles.dayNumber}>{day.day}</span>
            <span className={styles.dayMonth}>{day.month}</span>
          </>
        ) : (
          <span className={styles.dayUnknown}>a definir</span>
        )}
      </time>

      <div className={styles.content}>
        <div className={styles.header}>
          <h4 className={styles.name}>{launch.name}</h4>
          <StatusBadge status={launch.status} />
        </div>
        <p className={styles.meta}>
          {[formatLaunchDate(launch.date, launch.datePrecision), launch.launchPad?.location ?? launch.launchPad?.name]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <LaunchDetailsLink launch={launch} section={section} />
      </div>

      {launch.thumbnailUrl && (
        <FadeInImage className={styles.thumbnail} src={launch.thumbnailUrl} alt="" loading="lazy" />
      )}
    </article>
  );
}
