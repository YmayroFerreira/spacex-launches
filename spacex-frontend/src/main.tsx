import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { initContentsquare } from './analytics/contentsquare';
import { initAnalytics } from './analytics/posthog';
import { createQueryClient } from './lib/queryClient/queryClient';
import { routes } from './router';
import './index.css';

// Analytics primeiro: quanto antes o PostHog começa a carregar as flags,
// menos tempo o destaque fica esperando a variante do teste A/B.
initAnalytics();
initContentsquare();

const queryClient = createQueryClient();
// Roteador ligado ao endereço do navegador (history API): /, /lancamento/:id, ...
const router = createBrowserRouter(routes);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado no index.html');
}

// Providers: o React Query (cache das chamadas à API) por fora, para todas as páginas
// compartilharem o mesmo cache; o RouterProvider escolhe a página pelo endereço.
createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
