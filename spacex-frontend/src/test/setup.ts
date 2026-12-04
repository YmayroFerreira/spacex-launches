// Adiciona verificações de DOM ao expect (ex.: toBeInTheDocument, toBeDisabled).
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// O jsdom não implementa a rolagem da janela; o ScrollRestoration do React Router a usa
// a cada troca de página. Nos testes não há o que rolar, então vira "não faz nada".
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.useRealTimers();
  // Testes do A/B mexem na URL (?ab=test); cada teste começa na raiz.
  window.history.replaceState(null, '', '/');
});
