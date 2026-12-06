import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { track } from '../../analytics/posthog';
import { nextLaunch } from '../../test/fixtures';
import { LaunchDetailsLink } from './LaunchDetailsLink';

// Mantém o módulo real, trocando só o track() por um espião.
vi.mock('../../analytics/posthog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../analytics/posthog')>()),
  track: vi.fn(),
}));

/** Um roteador mínimo: o link numa página e um texto no lugar da página de detalhes. */
function renderLink() {
  const router = createMemoryRouter([
    { path: '/', element: <LaunchDetailsLink launch={nextLaunch} section="upcoming" /> },
    { path: '/lancamento/:id', element: <p>Página de detalhes</p> },
  ]);
  render(<RouterProvider router={router} />);
  return router;
}

describe('LaunchDetailsLink', () => {
  it('é um link para a página do lançamento, com nome acessível único', () => {
    renderLink();

    expect(screen.getByRole('link', { name: 'Ver detalhes de Falcon 9 Block 5 | NROL-132' })).toHaveAttribute(
      'href',
      '/lancamento/next-1',
    );
  });

  it('envia o evento de conversão do teste A/B e abre a página de detalhes', async () => {
    const user = userEvent.setup();
    const router = renderLink();

    await user.click(screen.getByRole('link', { name: /Ver detalhes/ }));

    expect(track).toHaveBeenCalledExactlyOnceWith('launch_details_clicked', {
      launch_id: 'next-1',
      launch_name: 'Falcon 9 Block 5 | NROL-132',
      section: 'upcoming',
    });
    expect(await screen.findByText('Página de detalhes')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lancamento/next-1');
  });
});
