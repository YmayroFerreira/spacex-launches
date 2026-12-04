import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initHotjar } from './analytics/hotjar';
import { initAnalytics } from './analytics/posthog';
import { createQueryClient } from './lib/queryClient';
import './index.css';

// Analytics primeiro: quanto antes o PostHog começa a carregar as flags,
// menos tempo o destaque fica esperando a variante do teste A/B.
initAnalytics();
initHotjar();

const queryClient = createQueryClient();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado no index.html');
}

// Provider: disponibiliza o React Query (cache das chamadas à API) para todos os componentes.
createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
