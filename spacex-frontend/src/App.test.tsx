import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { jsonResponse, latestLaunch, nextLaunch, page } from './test/fixtures';

/**
 * Teste de ponta a ponta do frontend: renderiza a página inteira com um fetch falso
 * que responde como o spacex-backend. Nenhuma chamada de rede de verdade.
 */

function renderApp(routes: (url: URL) => Response) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => routes(new URL(String(input))));
  vi.stubGlobal('fetch', fetchMock);

  // retry: false para um erro aparecer na hora, sem novas tentativas.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
  return { fetchMock };
}

function backend(url: URL): Response {
  switch (url.pathname) {
    case '/launches/next':
      return jsonResponse({ data: nextLaunch });
    case '/launches/latest':
      return jsonResponse({ data: latestLaunch });
    case '/launches/upcoming':
      return jsonResponse(
        page([{ ...nextLaunch, name: `Upcoming página ${url.searchParams.get('page')}` }], {
          page: Number(url.searchParams.get('page')),
          totalPages: 3,
          total: 25,
          hasNextPage: true,
          hasPreviousPage: url.searchParams.get('page') !== '1',
        }),
      );
    case '/launches/past':
      return jsonResponse(page([latestLaunch]));
    default:
      return jsonResponse({ error: 'Not Found', message: 'Rota inexistente' }, 404);
  }
}

describe('App', () => {
  it('mostra as 4 informações pedidas no desafio', async () => {
    renderApp(backend);

    const next = screen.getByRole('region', { name: 'Próximo lançamento' });
    const latest = screen.getByRole('region', { name: 'Último lançamento' });

    expect(await within(next).findByText('Falcon 9 Block 5 | NROL-132')).toBeInTheDocument();
    expect(await within(latest).findByText('Falcon 9 Block 5 | CHORUS')).toBeInTheDocument();
    expect(await screen.findByText('Upcoming página 1')).toBeInTheDocument();
    // números do topo: vêm do pagination.total das listas, sem chamada extra
    expect(screen.getByText('Próximos lançamentos', { selector: 'dt' }).nextElementSibling).toHaveTextContent('25');
    expect(
      await within(screen.getByRole('region', { name: 'Lançamentos passados' })).findByText(
        'Falcon 9 Block 5 | CHORUS',
      ),
    ).toBeInTheDocument();
  });

  it('troca de página nos próximos lançamentos', async () => {
    const user = userEvent.setup();
    const { fetchMock } = renderApp(backend);
    const upcoming = screen.getByRole('region', { name: 'Próximos lançamentos' });

    await within(upcoming).findByText('Upcoming página 1');
    await user.click(within(upcoming).getByRole('button', { name: 'Próxima' }));

    expect(await within(upcoming).findByText('Upcoming página 2')).toBeInTheDocument();
    expect(within(upcoming).getByText('Página 2 de 3')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/launches/upcoming?page=2'), expect.anything());
  });

  describe('teste A/B do destaque', () => {
    const withImage = (url: URL) =>
      url.pathname === '/launches/next'
        ? jsonResponse({ data: { ...nextLaunch, imageUrl: 'https://example.com/foguete.jpg', imageCredit: 'SpaceX' } })
        : backend(url);

    it('controle: sem PostHog configurado, o destaque não tem imagem', async () => {
      renderApp(withImage);
      const hero = screen.getByRole('region', { name: 'Próximo lançamento' });

      await within(hero).findByText('Falcon 9 Block 5 | NROL-132');
      expect(within(hero).queryByRole('img')).not.toBeInTheDocument();
      expect(within(hero).getByRole('timer')).toHaveAccessibleName(/^Tempo (até a decolagem|desde a hora prevista): /);
    });

    it('teste: com ?ab=test o destaque mostra a imagem do foguete', async () => {
      window.history.replaceState(null, '', '/?ab=test');
      renderApp(withImage);
      const hero = screen.getByRole('region', { name: 'Próximo lançamento' });

      expect(
        await within(hero).findByRole('img', { name: 'Imagem do lançamento Falcon 9 Block 5 | NROL-132' }),
      ).toHaveAttribute('src', 'https://example.com/foguete.jpg');
      expect(within(hero).getByText('Foto: SpaceX')).toBeInTheDocument();
    });
  });

  it('mostra a mensagem de erro da API e permite tentar de novo', async () => {
    const user = userEvent.setup();
    let fail = true;
    renderApp((url) => {
      if (url.pathname === '/launches/next' && fail) {
        return jsonResponse({ error: 'Service Unavailable', message: 'Limite da LL2 atingido' }, 503);
      }
      return backend(url);
    });
    const next = screen.getByRole('region', { name: 'Próximo lançamento' });

    expect(await within(next).findByRole('alert')).toHaveTextContent('Limite da LL2 atingido');

    fail = false;
    await user.click(within(next).getByRole('button', { name: 'Tentar novamente' }));

    expect(await within(next).findByText('Falcon 9 Block 5 | NROL-132')).toBeInTheDocument();
  });
});
