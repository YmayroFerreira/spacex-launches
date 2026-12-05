import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Countdown } from './Countdown';

const LAUNCH = '2026-12-05T20:00:00Z';

describe('Countdown', () => {
  it('antes da hora: só os blocos, sem "T-" e sem o aviso de "desde"', () => {
    vi.useFakeTimers({ now: new Date('2026-12-04T18:00:00Z') });
    const { container } = render(<Countdown date={LAUNCH} />);

    expect(screen.getByRole('timer')).toHaveAccessibleName(
      'Tempo até a decolagem: 1 dia, 2 horas, 0 minutos e 0 segundos',
    );
    expect(container).not.toHaveTextContent('T-');
    expect(screen.queryByText('Desde a hora prevista')).not.toBeInTheDocument();
  });

  it('depois da hora: avisa que a contagem agora é "desde a hora prevista"', () => {
    vi.useFakeTimers({ now: new Date('2026-12-05T20:05:00Z') });
    const { container } = render(<Countdown date={LAUNCH} />);

    expect(screen.getByText('Desde a hora prevista')).toBeInTheDocument();
    expect(container).not.toHaveTextContent('T+');
  });
});
