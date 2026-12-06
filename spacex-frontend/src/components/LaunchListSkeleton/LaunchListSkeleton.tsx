import hud from '../../styles/hud.module.css';
import styles from './LaunchListSkeleton.module.css';

interface LaunchListSkeletonProps {
  /** O mesmo formato da lista de verdade: linha do tempo, grade de cards ou um card só. */
  layout: 'timeline' | 'grid' | 'single';
  count?: number;
}

/**
 * Esqueleto de uma lista enquanto os dados chegam: blocos cinza com um brilho passando,
 * no formato e no tamanho dos itens de verdade. Assim a página já tem o "desenho" final
 * e não pula quando o conteúdo aparece.
 *
 * Para o leitor de tela: role="status" com o texto "Carregando lançamentos…" (escondido
 * da tela); os blocos são decorativos (aria-hidden).
 */
export function LaunchListSkeleton({ layout, count = 5 }: LaunchListSkeletonProps) {
  const items = Array.from({ length: count }, (_, index) => index);

  return (
    <div role="status" className={styles.wrapper}>
      <span className={hud.srOnly}>Carregando lançamentos…</span>

      {layout === 'timeline' && (
        <div className={styles.timeline} aria-hidden="true">
          <span className={`${styles.block} ${styles.month}`} />
          {items.map((item) => (
            <div key={item} className={`${hud.frame} ${styles.timelineItem}`}>
              <span className={`${styles.block} ${styles.day}`} />
              <div className={styles.lines}>
                <span className={`${styles.block} ${styles.title}`} />
                <span className={`${styles.block} ${styles.text}`} />
                <span className={`${styles.block} ${styles.button}`} />
              </div>
              <span className={`${styles.block} ${styles.thumbnail}`} />
            </div>
          ))}
        </div>
      )}

      {layout !== 'timeline' && (
        <div className={layout === 'grid' ? styles.grid : undefined} aria-hidden="true">
          {items.map((item) => (
            <div key={item} className={`${hud.frame} ${styles.card}`}>
              <span className={`${styles.block} ${styles.media}`} />
              <div className={styles.lines}>
                <span className={`${styles.block} ${styles.title}`} />
                <span className={`${styles.block} ${styles.text}`} />
                <span className={`${styles.block} ${styles.text}`} />
                <span className={`${styles.block} ${styles.button}`} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
