import type { Launch } from '../../api/types';
import { formatLaunchDate } from '../../lib/format/format';
import hud from '../../styles/hud.module.css';
import { FadeInImage } from '../FadeInImage/FadeInImage';
import { LaunchDetailsLink, type LaunchSection } from '../LaunchDetailsLink/LaunchDetailsLink';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import styles from './LaunchCard.module.css';

interface LaunchCardProps {
  launch: Launch;
  /** Seção da página onde o card está (vai no evento de "Ver detalhes"). */
  section: LaunchSection;
}

/** Card com foto e dados principais de um lançamento. Só exibe: não busca dados. */
export function LaunchCard({ launch, section }: LaunchCardProps) {
  return (
    <article className={`${hud.frame} ${styles.card}`}>
      <figure className={styles.media}>
        {launch.thumbnailUrl ? (
          // alt vazio: a imagem é decorativa, o nome do lançamento já está no texto.
          // loading="lazy": só baixa quando o card chega perto da tela.
          <FadeInImage src={launch.thumbnailUrl} alt="" loading="lazy" />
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
