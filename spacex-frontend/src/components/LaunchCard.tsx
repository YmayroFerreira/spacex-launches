import type { Launch } from '../api/types';
import { formatLaunchDate } from '../lib/format';
import styles from './LaunchCard.module.css';
import { LaunchDetails, type LaunchSection } from './LaunchDetails';
import { StatusBadge } from './StatusBadge';

interface LaunchCardProps {
  launch: Launch;
  /** Seção da página onde o card está (vai no evento de "Ver detalhes"). */
  section: LaunchSection;
}

/** Card com os dados principais de um lançamento. Só exibe: não busca dados. */
export function LaunchCard({ launch, section }: LaunchCardProps) {
  return (
    <article className={styles.card}>
      {launch.thumbnailUrl && (
        // alt vazio: a imagem é decorativa, o nome do lançamento já está no texto.
        // loading="lazy": só baixa quando o card chega perto da tela.
        <img className={styles.thumbnail} src={launch.thumbnailUrl} alt="" loading="lazy" />
      )}

      <div className={styles.body}>
        <header className={styles.header}>
          <h3 className={styles.name}>{launch.name}</h3>
          <StatusBadge status={launch.status} />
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
          {launch.launchPad && (
            <>
              <dt>Local</dt>
              <dd>{launch.launchPad.location ?? launch.launchPad.name}</dd>
            </>
          )}
        </dl>

        <LaunchDetails launch={launch} section={section} />
      </div>
    </article>
  );
}
