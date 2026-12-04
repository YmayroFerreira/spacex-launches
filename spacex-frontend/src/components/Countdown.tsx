import { useNow } from '../hooks/useNow';
import { formatCountdown, getCountdown } from '../lib/countdown';

/**
 * Contagem regressiva até a decolagem, atualizada a cada segundo.
 * role="timer" avisa leitores de tela que é um relógio, sem ler cada segundo em voz alta.
 */
export function Countdown({ date, className }: { date: string; className?: string }) {
  const now = useNow();
  return (
    <p role="timer" className={className}>
      {formatCountdown(getCountdown(date, now))}
    </p>
  );
}
