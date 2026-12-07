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

initAnalytics();
initContentsquare();

const queryClient = createQueryClient();
const router = createBrowserRouter(routes);

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado no index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
