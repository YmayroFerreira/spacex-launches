import hud from '../styles/hud.module.css';
import styles from './StatsBar.module.css';

interface StatsBarProps {
  /** Totais que já vêm no pagination das listas: nenhuma chamada extra à API. */
  upcomingTotal: number | undefined;
  pastTotal: number | undefined;
}

const format = (value: number | undefined) => (value === undefined ? '—' : value.toLocaleString('pt-BR'));

/** Números do topo da página: quantos lançamentos vêm por aí e quantos já aconteceram. */
export function StatsBar({ upcomingTotal, pastTotal }: StatsBarProps) {
  return (
    <dl className={styles.stats}>
      <div className={`${hud.frame} ${styles.stat}`}>
        <dt>Próximos lançamentos</dt>
        <dd>{format(upcomingTotal)}</dd>
      </div>
      <div className={`${hud.frame} ${styles.stat}`}>
        <dt>Lançamentos no histórico</dt>
        <dd>{format(pastTotal)}</dd>
      </div>
    </dl>
  );
}
