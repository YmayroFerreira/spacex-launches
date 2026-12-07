import hud from '../../styles/hud.module.css';
import styles from './StatsBar.module.css';

interface StatsBarProps {
  upcomingTotal: number | undefined;
  pastTotal: number | undefined;
}

function Value({ value }: { value: number | undefined }) {
  if (value === undefined) return <>—</>;
  return <>{value.toLocaleString('pt-BR')}</>;
}

export function StatsBar({ upcomingTotal, pastTotal }: StatsBarProps) {
  return (
    <dl className={styles.stats}>
      <div className={`${hud.frame} ${styles.stat}`}>
        <dt>Próximos lançamentos</dt>
        <dd>
          <Value value={upcomingTotal} />
        </dd>
      </div>
      <div className={`${hud.frame} ${styles.stat}`}>
        <dt>Lançamentos no histórico</dt>
        <dd>
          <Value value={pastTotal} />
        </dd>
      </div>
    </dl>
  );
}
