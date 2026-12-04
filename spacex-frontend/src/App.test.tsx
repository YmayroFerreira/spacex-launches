import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetHeroVariant } from './analytics/heroVariant';
import { createQueryClient } from './lib/queryClient';
import { routes } from './router';
import { jsonResponse, latestLaunch, nextLaunch, page } from './test/fixtures';

/**
 * Teste de ponta a ponta do frontend: renderiza o app inteiro, com as rotas de verdade,
 * num roteador em memória (createMemoryRouter: o "endereço" não é o do navegador) e um
 * fetch falso que responde como o spacex-backend. Nenhuma chamada de rede de verdade.
 */

function renderApp(backendRoutes: (url: URL) => Response, initialPath = '/') {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => backendRoutes(new URL(String(input))));
  vi.stubGlobal('fetch', fetchMock);

  // A MESMA configuração da aplicação (ex.: staleTime), mudando só o retry:
  // sem novas tentativas, um erro aparece na hora.
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { fetchMock, router };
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
    case '/launches/latest-1':
      return jsonResponse({
        data: { ...latestLaunch, mission: { ...latestLaunch.mission, description: 'Satélite.' } },
      });
    default:
      return jsonResponse({ error: 'Not Found', message: 'Lançamento da SpaceX não encontrado' }, 404);
  }
}

/** Quantas chamadas o fetch falso recebeu para um caminho. */
const callsTo = (fetchMock: ReturnType<typeof vi.fn>, pathname: string) =>
  fetchMock.mock.calls.filter(([input]) => new URL(String(input)).pathname === pathname).length;

beforeEach(() => {
  // A variante do A/B vale para a "visita"; cada teste é uma visita nova.
  forgetHeroVariant();
});

describe('página inicial', () => {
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

  it('troca de página nos próximos lançamentos e guarda a página na URL', async () => {
    const user = userEvent.setup();
    const { fetchMock, router } = renderApp(backend);
    const upcoming = screen.getByRole('region', { name: 'Próximos lançamentos' });

    await within(upcoming).findByText('Upcoming página 1');
    await user.click(within(upcoming).getByRole('button', { name: 'Próxima' }));

    expect(await within(upcoming).findByText('Upcoming página 2')).toBeInTheDocument();
    expect(within(upcoming).getByText('Página 2 de 3')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/launches/upcoming?page=2'), expect.anything());
    expect(router.state.location.search).toBe('?proximos=2');
  });

  it('abre na página das listas que está na URL', async () => {
    renderApp(backend, '/?proximos=3');
    const upcoming = screen.getByRole('region', { name: 'Próximos lançamentos' });

    expect(await within(upcoming).findByText('Upcoming página 3')).toBeInTheDocument();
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

describe('página de detalhes', () => {
  it('abre pelo "Ver detalhes" usando o que já foi carregado, e volta para a lista', async () => {
    const user = userEvent.setup();
    const { fetchMock, router } = renderApp(backend);
    const hero = screen.getByRole('region', { name: 'Próximo lançamento' });

    await user.click(await within(hero).findByRole('link', { name: 'Ver detalhes de Falcon 9 Block 5 | NROL-132' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Falcon 9 Block 5 | NROL-132' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lancamento/next-1');
    expect(screen.getByText('Government/Top Secret')).toBeInTheDocument(); // ficha: tipo de missão
    // O lançamento veio do cache da página inicial: nenhuma chamada a /launches/next-1.
    expect(callsTo(fetchMock, '/launches/next-1')).toBe(0);

    await user.click(screen.getByRole('link', { name: 'Voltar para os lançamentos' }));

    expect(await screen.findByRole('region', { name: 'Próximo lançamento' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('link direto: busca o lançamento na API pelo id', async () => {
    const { fetchMock } = renderApp(backend, '/lancamento/latest-1');

    expect(await screen.findByRole('heading', { level: 1, name: 'Falcon 9 Block 5 | CHORUS' })).toBeInTheDocument();
    expect(screen.getByText('Satélite.')).toBeInTheDocument(); // descrição da missão
    expect(callsTo(fetchMock, '/launches/latest-1')).toBe(1);
    // Sem página anterior no app, o "voltar" é um link comum para a página inicial.
    expect(screen.getByRole('link', { name: 'Voltar para os lançamentos' })).toHaveAttribute('href', '/');
  });

  it('lançamento inexistente: mostra "não encontrado" com caminho de volta', async () => {
    renderApp(backend, '/lancamento/nao-existe');

    expect(await screen.findByRole('heading', { level: 1, name: 'Lançamento não encontrado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver os lançamentos' })).toHaveAttribute('href', '/');
  });
});

it('endereço desconhecido: página não encontrada', () => {
  renderApp(backend, '/qualquer/coisa');

  expect(screen.getByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeInTheDocument();
});
