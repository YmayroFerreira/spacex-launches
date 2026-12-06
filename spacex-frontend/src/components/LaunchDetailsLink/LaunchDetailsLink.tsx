import { Link } from 'react-router';
import { EVENTS, track } from '../../analytics/posthog';
import type { Launch } from '../../api/types';
import { paths } from '../../lib/paths/paths';
import styles from './LaunchDetailsLink.module.css';

/**
 * Onde o lançamento estava (vai junto no evento, para comparar seções).
 * 'upcoming'/'past' = prévia na página inicial; 'upcoming_page'/'past_page' = páginas "Ver todos".
 */
export type LaunchSection = 'next' | 'latest' | 'upcoming' | 'past' | 'upcoming_page' | 'past_page';

interface LaunchDetailsLinkProps {
  launch: Launch;
  section: LaunchSection;
}

/**
 * Link "Ver detalhes", que leva à página do lançamento (/lancamento/:id).
 *
 * O clique é a MÉTRICA DE CONVERSÃO do teste A/B: envia o evento launch_details_clicked
 * ao PostHog antes de trocar de página. A navegação não recarrega o site (é uma SPA),
 * então o evento não se perde no caminho.
 *
 * É um link (<a>), e não um botão, porque leva a outro endereço: dá para abrir em
 * nova aba, copiar o endereço, e o leitor de tela anuncia "link".
 */
export function LaunchDetailsLink({ launch, section }: LaunchDetailsLinkProps) {
  return (
    <Link
      to={paths.launch(launch.id)}
      className={styles.link}
      // Vários "Ver detalhes" na mesma página: o nome acessível diz DE QUAL lançamento é cada um.
      aria-label={`Ver detalhes de ${launch.name}`}
      onClick={() => track(EVENTS.launchDetailsClicked, { launch_id: launch.id, launch_name: launch.name, section })}
    >
      Ver detalhes <span aria-hidden="true">›</span>
    </Link>
  );
}
