import { useId, useState } from 'react';
import { EVENTS, track } from '../analytics/posthog';
import type { Launch } from '../api/types';
import { formatLaunchDate } from '../lib/format';
import styles from './LaunchDetails.module.css';

/** Onde o lançamento estava na página (vai junto no evento, para comparar seções). */
export type LaunchSection = 'next' | 'latest' | 'upcoming' | 'past';

interface LaunchDetailsProps {
  launch: Launch;
  section: LaunchSection;
}

/**
 * Botão "Ver detalhes" + painel expansível.
 *
 * Abrir o painel é a MÉTRICA DE CONVERSÃO do teste A/B: envia o evento
 * launch_details_clicked ao PostHog. Só conta ao abrir (fechar não é interesse).
 */
export function LaunchDetails({ launch, section }: LaunchDetailsProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  function toggle() {
    if (!open) {
      track(EVENTS.launchDetailsClicked, { launch_id: launch.id, launch_name: launch.name, section });
    }
    setOpen(!open);
  }

  const items = detailItems(launch);

  return (
    <div className={styles.wrapper}>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={toggle}>
        {open ? 'Ocultar detalhes' : 'Ver detalhes'}
      </button>

      <div id={panelId} hidden={!open} className={styles.panel}>
        {launch.mission?.description && <p className={styles.description}>{launch.mission.description}</p>}

        {items.length > 0 ? (
          <dl className={styles.list}>
            {items.map(([term, value]) => (
              <div key={term} className={styles.item}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          !launch.mission?.description && <p>Sem mais detalhes disponíveis.</p>
        )}
      </div>
    </div>
  );
}

/** Monta a lista [rótulo, valor] só com o que a LL2 informou. */
function detailItems(launch: Launch): Array<[string, string]> {
  const items: Array<[string, string | null | undefined]> = [
    ['Missão', launch.mission && [launch.mission.name, launch.mission.type].filter(Boolean).join(' · ')],
    ['Órbita', launch.mission?.orbit],
    ['Plataforma', launch.launchPad?.name],
    ['Janela', formatWindow(launch)],
    ['Chance de clima favorável', launch.probability === null ? null : `${launch.probability}%`],
    ['Situação', launch.status.description],
    ['Motivo da falha', launch.failReason],
  ];
  return items.filter((item): item is [string, string] => Boolean(item[1]));
}

function formatWindow({ windowStart, windowEnd }: Launch): string | null {
  if (!windowStart || !windowEnd) return null;
  if (windowStart === windowEnd) return `${formatLaunchDate(windowStart, 'Minute')} (instantânea)`;
  return `${formatLaunchDate(windowStart, 'Minute')} até ${formatLaunchDate(windowEnd, 'Minute')}`;
}
