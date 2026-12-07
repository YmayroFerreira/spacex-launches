import { Link } from 'react-router';
import { EVENTS, track } from '../../analytics/posthog';
import type { Launch } from '../../api/types';
import { paths } from '../../lib/paths/paths';
import styles from './LaunchDetailsLink.module.css';

export type LaunchSection = 'next' | 'latest' | 'upcoming' | 'past' | 'upcoming_page' | 'past_page';

interface LaunchDetailsLinkProps {
  launch: Launch;
  section: LaunchSection;
  label?: string;
  appearance?: 'default' | 'primary';
}

export function LaunchDetailsLink({
  launch,
  section,
  label = 'Ver detalhes',
  appearance = 'default',
}: LaunchDetailsLinkProps) {
  return (
    <Link
      to={paths.launch(launch.id)}
      className={`${styles.link} ${appearance === 'primary' ? styles.primary : ''}`}
      aria-label={`${label} de ${launch.name}`}
      onClick={() => track(EVENTS.launchDetailsClicked, { launch_id: launch.id, launch_name: launch.name, section })}
    >
      {label} <span aria-hidden="true">›</span>
    </Link>
  );
}
