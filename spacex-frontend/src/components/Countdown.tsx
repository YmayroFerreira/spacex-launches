import { useNow } from '../hooks/useNow';
import { describeCountdown, getCountdown } from '../lib/countdown';
import styles from './Countdown.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Contagem regressiva em blocos (dias | horas | min | seg), atualizada a cada segundo.
 *
 * role="timer" diz ao leitor de tela que é um relógio, SEM anunciar cada segundo.
 * O aria-label traz a versão em texto corrido; os blocos visuais ficam escondidos
 * do leitor (aria-hidden), porque "02 dias 04 horas" lido bloco a bloco confunde.
 */
export function Countdown({ date }: { date: string }) {
  const countdown = getCountdown(date, useNow());
  const units = [
    { label: 'dias', value: countdown.days },
    { label: 'horas', value: countdown.hours },
    { label: 'min', value: countdown.minutes },
    { label: 'seg', value: countdown.seconds },
  ];

  return (
    <div role="timer" aria-label={describeCountdown(countdown)} className={styles.countdown}>
      <span className={styles.sign} aria-hidden="true">
        T{countdown.sign}
      </span>
      {units.map((unit) => (
        <span key={unit.label} className={styles.unit} aria-hidden="true">
          <span className={styles.value}>{pad(unit.value)}</span>
          <span className={styles.label}>{unit.label}</span>
        </span>
      ))}
    </div>
  );
}
