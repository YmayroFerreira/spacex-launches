import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { track } from '../analytics/posthog';
import { nextLaunch } from '../test/fixtures';
import { LaunchDetails } from './LaunchDetails';

// Mantém o módulo real, trocando só o track() por um espião.
vi.mock('../analytics/posthog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../analytics/posthog')>()),
  track: vi.fn(),
}));

describe('LaunchDetails', () => {
  it('abre os detalhes e envia o evento de conversão do teste A/B', async () => {
    const user = userEvent.setup();
    render(<LaunchDetails launch={nextLaunch} section="upcoming" />);

    const button = screen.getByRole('button', { name: 'Ver detalhes' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('NROL-132 · Government/Top Secret')).not.toBeVisible();

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveTextContent('Ocultar detalhes');
    expect(screen.getByText('NROL-132 · Government/Top Secret')).toBeVisible();
    expect(track).toHaveBeenCalledExactlyOnceWith('launch_details_clicked', {
      launch_id: 'next-1',
      launch_name: 'Falcon 9 Block 5 | NROL-132',
      section: 'upcoming',
    });
  });

  it('não conta de novo ao fechar', async () => {
    const user = userEvent.setup();
    render(<LaunchDetails launch={nextLaunch} section="past" />);

    await user.click(screen.getByRole('button', { name: 'Ver detalhes' }));
    await user.click(screen.getByRole('button', { name: 'Ocultar detalhes' }));

    expect(screen.getByText('NROL-132 · Government/Top Secret')).not.toBeVisible();
    expect(track).toHaveBeenCalledTimes(1);
  });

  it('mostra a janela de lançamento e omite o que a LL2 não informou', async () => {
    const user = userEvent.setup();
    render(<LaunchDetails launch={nextLaunch} section="next" />);
    await user.click(screen.getByRole('button', { name: 'Ver detalhes' }));

    expect(screen.getByText('Janela')).toBeInTheDocument();
    expect(screen.queryByText('Motivo da falha')).not.toBeInTheDocument(); // failReason: null
    expect(screen.queryByText('Chance de clima favorável')).not.toBeInTheDocument(); // probability: null
  });
});
