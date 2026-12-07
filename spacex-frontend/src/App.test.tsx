import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetHeroVariant } from './analytics/heroVariant';
import { createQueryClient } from './lib/queryClient/queryClient';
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
    case '/launches/upcoming': {
      // 3 páginas (25 no total). Páginas existentes têm 7 itens, "Upcoming p<página> #<n>";
      // além da última, a lista vem vazia, como no backend de verdade.
      const pageNumber = Number(url.searchParams.get('page'));
      const items =
        pageNumber <= 3
          ? Array.from({ length: 7 }, (_, index) => ({
              ...nextLaunch,
              id: `up-${pageNumber}-${index + 1}`,
              name: `Upcoming p${pageNumber} #${index + 1}`,
            }))
          : [];
      return jsonResponse(
        page(items, {
          page: pageNumber,
          totalPages: 3,
          total: 25,
          hasNextPage: pageNumber < 3,
          hasPreviousPage: pageNumber > 1,
        }),
      );
    }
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
    expect(await screen.findByText('Upcoming p1 #1')).toBeInTheDocument();
    // números do topo: vêm do pagination.total das listas, sem chamada extra
    expect(screen.getByText('Próximos lançamentos', { selector: 'dt' }).nextElementSibling).toHaveTextContent('25');
    expect(
      await within(screen.getByRole('region', { name: 'Lançamentos passados' })).findByText(
        'Falcon 9 Block 5 | CHORUS',
      ),
    ).toBeInTheDocument();
  });

  it('mostra só os 5 primeiros de cada lista, com o link "Ver todos"', async () => {
    renderApp(backend);
    const upcoming = screen.getByRole('region', { name: 'Próximos lançamentos' });

    await within(upcoming).findByText('Upcoming p1 #1');

    // A API devolve 7 (a página de 10 do backend); a prévia corta nos 5 primeiros.
    expect(within(upcoming).getAllByRole('article')).toHaveLength(5);
    expect(within(upcoming).queryByText('Upcoming p1 #6')).not.toBeInTheDocument();
    const seeAll = within(upcoming).getByRole('link', { name: 'Ver todos os próximos lançamentos' });
    expect(seeAll).toHaveAttribute('href', '/proximos');
    expect(seeAll).toHaveTextContent('Ver todos (25)');
  });

  describe('teste A/B do destaque', () => {
    const withImage = (url: URL) =>
      url.pathname === '/launches/next'
        ? jsonResponse({ data: { ...nextLaunch, imageUrl: 'https://example.com/foguete.jpg', imageCredit: 'SpaceX' } })
        : backend(url);

    it('controle: sem PostHog configurado, o destaque clássico (sem foto, ficha e "Ver detalhes")', async () => {
      renderApp(withImage);
      const hero = screen.getByRole('region', { name: 'Próximo lançamento' });

      await within(hero).findByText('Falcon 9 Block 5 | NROL-132');
      expect(hero).toHaveAttribute('data-variant', 'control');
      expect(within(hero).queryByRole('img')).not.toBeInTheDocument();
      expect(within(hero).getByText('Foguete')).toBeInTheDocument(); // a ficha técnica
      expect(
        within(hero).getByRole('link', { name: 'Ver detalhes de Falcon 9 Block 5 | NROL-132' }),
      ).toBeInTheDocument();
      expect(within(hero).getByRole('timer')).toHaveAccessibleName(/^Tempo (até a decolagem|desde a hora prevista): /);
    });

    it('teste: com ?ab=test o destaque em "modo missão" (foto ao fundo e botão "Acompanhar lançamento")', async () => {
      window.history.replaceState(null, '', '/?ab=test');
      renderApp(withImage);
      const hero = screen.getByRole('region', { name: 'Próximo lançamento' });

      expect(
        await within(hero).findByRole('img', { name: 'Imagem do lançamento Falcon 9 Block 5 | NROL-132' }),
      ).toHaveAttribute('src', 'https://example.com/foguete.jpg');
      expect(hero).toHaveAttribute('data-variant', 'test');
      expect(within(hero).getByText('Foto: SpaceX')).toBeInTheDocument();
      expect(within(hero).queryByText('Foguete')).not.toBeInTheDocument(); // sem a ficha do controle
      const cta = within(hero).getByRole('link', { name: 'Acompanhar lançamento de Falcon 9 Block 5 | NROL-132' });
      expect(cta).toHaveAttribute('href', '/lancamento/next-1');
      expect(within(hero).getByRole('timer')).toBeInTheDocument();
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

describe('páginas "Ver todos"', () => {
  it('"Ver todos" abre a lista completa; a 1ª página vem do cache, sem nova chamada', async () => {
    const user = userEvent.setup();
    const { fetchMock, router } = renderApp(backend);
    const upcoming = screen.getByRole('region', { name: 'Próximos lançamentos' });
    await within(upcoming).findByText('Upcoming p1 #1');

    await user.click(within(upcoming).getByRole('link', { name: 'Ver todos os próximos lançamentos' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Próximos lançamentos' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/proximos');
    expect(screen.getAllByRole('article')).toHaveLength(7); // a página inteira, não só 5
    expect(callsTo(fetchMock, '/launches/upcoming')).toBe(1); // a mesma busca da página inicial
  });

  it('link compartilhado: abre direto na página que está na URL', async () => {
    const { fetchMock } = renderApp(backend, '/proximos?pagina=2');

    expect(await screen.findByText('Upcoming p2 #1')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/launches/upcoming?page=2'), expect.anything());
    expect(screen.getByRole('link', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page');
  });

  it('navega pela paginação (próxima, última, primeira) e grava a página na URL', async () => {
    const user = userEvent.setup();
    const { router } = renderApp(backend, '/proximos');
    const pagination = await screen.findByRole('navigation', { name: 'Paginação de próximos lançamentos' });

    // Na 1ª página, "Primeira" e "Anterior" aparecem esmaecidas, mas não são links.
    expect(within(pagination).queryByRole('link', { name: 'Primeira página' })).not.toBeInTheDocument();
    expect(within(pagination).queryByRole('link', { name: 'Página anterior' })).not.toBeInTheDocument();

    await user.click(within(pagination).getByRole('link', { name: 'Próxima página' }));
    expect(await screen.findByText('Upcoming p2 #1')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?pagina=2');

    await user.click(within(pagination).getByRole('link', { name: 'Última página' }));
    expect(await screen.findByText('Upcoming p3 #1')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?pagina=3');

    await user.click(within(pagination).getByRole('link', { name: 'Primeira página' }));
    expect(await screen.findByText('Upcoming p1 #1')).toBeInTheDocument();
    expect(router.state.location.search).toBe(''); // página 1 não aparece na URL
  });

  it('página que não existe mais (?pagina=99) vai para a última', async () => {
    const { router } = renderApp(backend, '/proximos?pagina=99');

    expect(await screen.findByText('Upcoming p3 #1')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?pagina=3');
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
