import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SLOW_FETCH_MS, SlowFetchNotice } from './SlowFetchNotice';

/** Uma consulta que nunca termina: simula o backend "dormindo". */
function renderWithEndlessFetch() {
  const client = new QueryClient();
  void client.prefetchQuery({ queryKey: ['lenta'], queryFn: () => new Promise(() => {}) });
  return render(
    <QueryClientProvider client={client}>
      <SlowFetchNotice />
    </QueryClientProvider>,
  );
}

describe('SlowFetchNotice', () => {
  it('sem busca em andamento, não mostra nada', () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <SlowFetchNotice />
      </QueryClientProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('busca em andamento: nada antes de 6 s; depois, o aviso de demora', () => {
    vi.useFakeTimers();
    const { container } = renderWithEndlessFetch();

    act(() => vi.advanceTimersByTime(SLOW_FETCH_MS - 1));
    expect(container).toBeEmptyDOMElement();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toHaveTextContent(/servidor estava em repouso/);
  });
});
