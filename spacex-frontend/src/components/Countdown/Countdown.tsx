import { useNow } from '../../hooks/useNow';
import { describeCountdown, getCountdown } from '../../lib/countdown/countdown';
import styles from './Countdown.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Contagem regressiva em blocos (dias | horas | min | seg), atualizada a cada segundo.
 *
 * role="timer" diz ao leitor de tela que é um relógio, SEM anunciar cada segundo.
 * O aria-label traz a versão em texto corrido; os blocos visuais ficam escondidos
 * do leitor (aria-hidden), porque "02 dias 04 horas" lido bloco a bloco confunde.
 *
 * Sem o "T-" na frente (visualmente poluía). Quando a hora prevista passa e a contagem
 * passa a subir, aparece "Desde a hora prevista", para não parecer que ainda falta tempo.
 *
 * size="large": números gigantes e centralizados (usado na versão B do teste A/B).
 */
export function Countdown({ date, size = 'normal' }: { date: string; size?: 'normal' | 'large' }) {
  const countdown = getCountdown(date, useNow());
  const units = [
    { label: 'dias', value: countdown.days },
    { label: 'horas', value: countdown.hours },
    { label: 'min', value: countdown.minutes },
    { label: 'seg', value: countdown.seconds },
  ];

  return (
    <div
      role="timer"
      aria-label={describeCountdown(countdown)}
      className={`${styles.countdown} ${size === 'large' ? styles.large : ''}`}
    >
      {countdown.sign === '+' && (
        <span className={styles.since} aria-hidden="true">
          Desde a hora prevista
        </span>
      )}
      {units.map((unit) => (
        <span key={unit.label} className={styles.unit} aria-hidden="true">
          <span className={styles.value}>{pad(unit.value)}</span>
          <span className={styles.label}>{unit.label}</span>
        </span>
      ))}
    </div>
  );
}
