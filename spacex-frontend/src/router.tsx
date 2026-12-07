import type { RouteObject } from 'react-router';
import { App } from './App';
import { paths } from './lib/paths/paths';
import { ErrorPage } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { LaunchListPage } from './pages/LaunchListPage';
import { LaunchPage } from './pages/LaunchPage';
import { NotFoundPage } from './pages/NotFoundPage';

export const routes: RouteObject[] = [
  {
    path: paths.home,
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: paths.upcoming, element: <LaunchListPage key="upcoming" kind="upcoming" /> },
      { path: paths.past, element: <LaunchListPage key="past" kind="past" /> },
      { path: paths.launchPattern, element: <LaunchPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
