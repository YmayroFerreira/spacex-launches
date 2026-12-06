import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Pagination } from './Pagination';

/** A paginação numa rota /lista, com a página na URL como ?pagina=N. */
function renderPagination(page: number, totalPages: number) {
  const linkTo = (target: number) => (target > 1 ? `/lista?pagina=${target}` : '/lista');
  const router = createMemoryRouter(
    [{ path: '/lista', element: <Pagination page={page} totalPages={totalPages} linkTo={linkTo} label="Paginação" /> }],
    { initialEntries: [linkTo(page)] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('Pagination', () => {
  it('uma página só: não mostra nada', () => {
    renderPagination(1, 1);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('até 5 páginas: um link por página, com a atual marcada', () => {
    renderPagination(3, 5);

    for (const number of [1, 2, 4, 5]) {
      expect(screen.getByRole('link', { name: `Página ${number}` })).not.toHaveAttribute('aria-current');
    }
    expect(screen.getByRole('link', { name: 'Página 3' })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('primeira, anterior, próxima e última apontam para as páginas certas', () => {
    renderPagination(3, 5);

    expect(screen.getByRole('link', { name: 'Primeira página' })).toHaveAttribute('href', '/lista');
    expect(screen.getByRole('link', { name: 'Página anterior' })).toHaveAttribute('href', '/lista?pagina=2');
    expect(screen.getByRole('link', { name: 'Próxima página' })).toHaveAttribute('href', '/lista?pagina=4');
    expect(screen.getByRole('link', { name: 'Última página' })).toHaveAttribute('href', '/lista?pagina=5');
  });

  it('na última página, "Próxima" e "Última" ficam desabilitadas', () => {
    renderPagination(5, 5);

    expect(screen.queryByRole('link', { name: 'Próxima página' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Última página' })).not.toBeInTheDocument();
    expect(screen.getByText('Última')).toBeInTheDocument(); // visível, esmaecida
  });

  describe('mais de 5 páginas: campo para digitar a página', () => {
    it('mostra a página atual no campo e o total', () => {
      renderPagination(4, 14);

      expect(screen.getByRole('spinbutton', { name: 'Página' })).toHaveValue(4);
      expect(screen.getByText('de 14')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Página 5' })).not.toBeInTheDocument();
    });

    it('digitar uma página e apertar Enter navega até ela', async () => {
      const user = userEvent.setup();
      const router = renderPagination(1, 14);

      await user.clear(screen.getByRole('spinbutton', { name: 'Página' }));
      await user.type(screen.getByRole('spinbutton', { name: 'Página' }), '12{Enter}');

      expect(router.state.location.search).toBe('?pagina=12');
    });

    it('página maior que o total vai para a última (botão "Ir")', async () => {
      const user = userEvent.setup();
      const router = renderPagination(1, 14);

      await user.clear(screen.getByRole('spinbutton', { name: 'Página' }));
      await user.type(screen.getByRole('spinbutton', { name: 'Página' }), '999');
      await user.click(screen.getByRole('button', { name: 'Ir' }));

      expect(router.state.location.search).toBe('?pagina=14');
    });

    it('campo vazio: não navega e volta a mostrar a página atual', async () => {
      const user = userEvent.setup();
      const router = renderPagination(4, 14);
      const input = screen.getByRole('spinbutton', { name: 'Página' });

      await user.clear(input);
      await user.click(screen.getByRole('button', { name: 'Ir' }));

      expect(router.state.location.search).toBe('?pagina=4');
      expect(input).toHaveValue(4);
    });
  });
});
