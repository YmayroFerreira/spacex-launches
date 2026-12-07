import type { Launch } from '../../api/types';
import styles from '../../styles/section.module.css';
import { LaunchCard } from '../LaunchCard/LaunchCard';
import type { LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { LaunchTimeline } from '../LaunchTimeline/LaunchTimeline';

export type LaunchListLayout = 'timeline' | 'grid';

interface LaunchListProps {
  launches: Launch[];
  layout: LaunchListLayout;
  section: LaunchSection;
}

export function LaunchList({ launches, layout, section }: LaunchListProps) {
  if (launches.length === 0) {
    return <p className={styles.empty}>Nenhum lançamento encontrado.</p>;
  }

  if (layout === 'timeline') {
    return <LaunchTimeline launches={launches} section={section} />;
  }

  return (
    <ul className={styles.grid}>
      {launches.map((launch) => (
        <li key={launch.id}>
          <LaunchCard launch={launch} section={section} />
        </li>
      ))}
    </ul>
  );
}
