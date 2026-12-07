import { type MouseEvent, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ApiError } from '../api/client';
import type { Launch } from '../api/types';
import { Countdown } from '../components/Countdown/Countdown';
import { QueryStatus } from '../components/QueryStatus/QueryStatus';
import { StatusBadge } from '../components/StatusBadge/StatusBadge';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLaunch } from '../hooks/useLaunches';
import { hasPreciseTime } from '../lib/countdown/countdown';
import { formatLaunchDate } from '../lib/format/format';
import { launchFacts } from '../lib/launchFacts/launchFacts';
import { paths } from '../lib/paths/paths';
import hud from '../styles/hud.module.css';
import styles from './LaunchPage.module.css';
import { NotFoundPage } from './NotFoundPage';

export function LaunchPage() {
  const { id = '' } = useParams();
  const query = useLaunch(id);
  const { data: launch, error } = query;

  if (!launch && error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return (
      <NotFoundPage
        title="Lançamento não encontrado"
        message="Não há lançamento da SpaceX neste endereço. Confira o link ou volte para a lista."
      />
    );
  }

  return (
    <main className={styles.page}>
      <BackLink />
      {launch ? (
        <LaunchView launch={launch} />
      ) : (
        <QueryStatus isPending={query.isPending} error={error} onRetry={() => query.refetch()} />
      )}
    </main>
  );
}

function BackLink() {
  const navigate = useNavigate();
  const location = useLocation();
  const cameFromApp = location.key !== 'default';

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0;
    if (cameFromApp && !opensElsewhere) {
      event.preventDefault();
      navigate(-1);
    }
  }

  return (
    <Link to={paths.home} className={styles.back} onClick={handleClick}>
      <span aria-hidden="true">‹</span> Voltar para os lançamentos
    </Link>
  );
}

function LaunchView({ launch }: { launch: Launch }) {
  useDocumentTitle(launch.name);

  const [imageFailed, setImageFailed] = useState(false);
  const [openedAt] = useState(Date.now);

  const image = imageFailed ? null : launch.imageUrl;
  const showCountdown = hasPreciseTime(launch.datePrecision) && Date.parse(launch.date) > openedAt;
  const facts = launchFacts(launch);

  return (
    <article className={styles.launch}>
      <figure className={image ? styles.media : styles.placeholder}>
        {image && <img src={image} alt={`Imagem do lançamento ${launch.name}`} onError={() => setImageFailed(true)} />}
        {image && launch.imageCredit && <figcaption className={styles.credit}>Foto: {launch.imageCredit}</figcaption>}
      </figure>

      <header className={styles.headline}>
        <div className={styles.badges}>
          <StatusBadge status={launch.status} />
          {launch.webcastLive && <span className={styles.live}>Ao vivo</span>}
        </div>
        <h1 className={styles.name}>{launch.name}</h1>
        <time className={styles.date} dateTime={launch.date}>
          {formatLaunchDate(launch.date, launch.datePrecision)}
        </time>
      </header>

      {showCountdown && <Countdown date={launch.date} />}

      <div className={styles.columns}>
        <section className={`${hud.frame} ${styles.panel}`}>
          <h2 className={styles.panelTitle}>Sobre a missão</h2>
          <p className={styles.description}>
            {launch.mission?.description ?? 'A Launch Library 2 ainda não publicou uma descrição desta missão.'}
          </p>
        </section>

        <section className={`${hud.frame} ${styles.panel}`}>
          <h2 className={styles.panelTitle}>Ficha do lançamento</h2>
          <dl className={styles.facts}>
            {facts.map(([term, value]) => (
              <div key={term} className={styles.fact}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </article>
  );
}
