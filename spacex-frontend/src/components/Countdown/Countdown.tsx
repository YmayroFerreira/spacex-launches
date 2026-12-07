import { useNow } from '../../hooks/useNow';
import { describeCountdown, getCountdown } from '../../lib/countdown/countdown';
import styles from './Countdown.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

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
