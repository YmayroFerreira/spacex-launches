import type { RouteObject } from 'react-router';
import { App } from './App';
import { paths } from './lib/paths';
import { ErrorPage } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { LaunchPage } from './pages/LaunchPage';
import { NotFoundPage } from './pages/NotFoundPage';

/**
 * Mapa de páginas do app (endereço -> componente).
 *
 * Fica separado do main.tsx para os testes usarem exatamente as mesmas rotas,
 * só que num roteador em memória (createMemoryRouter) em vez do navegador.
 */
export const routes: RouteObject[] = [
  {
    path: paths.home,
    element: <App />, // molde comum: o rodapé e o <Outlet /> onde entra a página
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> }, // "/"
      { path: paths.launchPattern, element: <LaunchPage /> }, // "/lancamento/:id"
      { path: '*', element: <NotFoundPage /> }, // qualquer outro endereço
    ],
  },
];
