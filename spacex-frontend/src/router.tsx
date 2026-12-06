import type { RouteObject } from 'react-router';
import { App } from './App';
import { paths } from './lib/paths/paths';
import { ErrorPage } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { LaunchListPage } from './pages/LaunchListPage';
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
      // key: as duas rotas usam o mesmo componente; sem a key, o React o reaproveitaria
      // ao trocar de uma para a outra, e a lista antiga apareceria enquanto a nova carrega.
      { path: paths.upcoming, element: <LaunchListPage key="upcoming" kind="upcoming" /> }, // "/proximos"
      { path: paths.past, element: <LaunchListPage key="past" kind="past" /> }, // "/passados"
      { path: paths.launchPattern, element: <LaunchPage /> }, // "/lancamento/:id"
      { path: '*', element: <NotFoundPage /> }, // qualquer outro endereço
    ],
  },
];
