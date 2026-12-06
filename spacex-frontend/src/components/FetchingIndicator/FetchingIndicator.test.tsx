import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FetchingIndicator, SLOW_FETCH_MS } from './FetchingIndicator';

/** Uma consulta que nunca termina: simula o backend "dormindo". */
function renderWithEndlessFetch() {
  const client = new QueryClient();
  void client.prefetchQuery({ queryKey: ['lenta'], queryFn: () => new Promise(() => {}) });
  return render(
    <QueryClientProvider client={client}>
      <FetchingIndicator />
    </QueryClientProvider>,
  );
}

describe('FetchingIndicator', () => {
  it('sem busca em andamento, não mostra nada', () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <FetchingIndicator />
      </QueryClientProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('busca rápida não pisca a barra; depois de 300 ms ela aparece; depois de 6 s, o aviso de demora', () => {
    vi.useFakeTimers();
    const { container } = renderWithEndlessFetch();

    expect(container).toBeEmptyDOMElement();

    act(() => vi.advanceTimersByTime(300));
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(SLOW_FETCH_MS));
    expect(screen.getByRole('status')).toHaveTextContent(/servidor estava em repouso/);
  });
});
