import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import Layout from './components/Layout.jsx';
import { Loading, PageHeader } from './components/ui.jsx';
import { LIST_PAGES } from './config/nav.js';
import ListPage from './pages/ListPage.jsx';
import Home from './pages/Home.jsx';
import { STATIC_SITE } from './lib/api.js';

const Detail = lazy(() => import('./pages/Detail.jsx'));
const Episodes = lazy(() => import('./pages/Episodes.jsx'));
const Universes = lazy(() => import('./pages/Universes.jsx'));
const Timelines = lazy(() => import('./pages/Timelines.jsx'));
const Stories = lazy(() => import('./pages/Stories.jsx'));
const Relationships = lazy(() => import('./pages/Relationships.jsx'));
const WatchFlow = lazy(() => import('./pages/WatchFlow.jsx'));
const Objects = lazy(() => import('./pages/Objects.jsx'));
const Cameos = lazy(() => import('./pages/Cameos.jsx'));
const Doomsday = lazy(() => import('./pages/Doomsday.jsx'));
const Learn = lazy(() => import('./pages/Learn.jsx'));
const LearnPath = lazy(() => import('./pages/LearnPath.jsx'));
const Progress = lazy(() => import('./pages/Progress.jsx'));
const SearchPage = lazy(() => import('./pages/Search.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Coverage = lazy(() => import('./pages/Coverage.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Compare = lazy(() => import('./pages/Compare.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// The static GitHub Pages build has no server, so content editing is not available there.
const StaticAdmin = () => (
  <PageHeader title="Admin" intro="Editing tools need the local server. This copy of the site is read-only: run the app on your computer (npm run dev) to edit content, then publish again." />
);

const S = (el) => <Suspense fallback={<Loading />}>{el}</Suspense>;

// BASE_URL is '/' locally and '/<repo>/' on GitHub Pages.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      ...Object.entries(LIST_PAGES).map(([path, cfg]) => ({ path: path.slice(1), element: <ListPage key={path} cfg={cfg} /> })),
      { path: 'e/:id', element: S(<Detail />) },
      { path: 'episodes', element: S(<Episodes />) },
      { path: 'universes', element: S(<Universes />) },
      { path: 'timelines', element: S(<Timelines />) },
      { path: 'stories', element: S(<Stories />) },
      { path: 'relationships', element: S(<Relationships />) },
      { path: 'watch-flow', element: S(<WatchFlow />) },
      { path: 'objects', element: S(<Objects />) },
      { path: 'cameos', element: S(<Cameos />) },
      { path: 'doomsday', element: S(<Doomsday />) },
      { path: 'learn', element: S(<Learn />) },
      { path: 'learn/:id', element: S(<LearnPath />) },
      { path: 'progress', element: S(<Progress />) },
      { path: 'search', element: S(<SearchPage />) },
      { path: 'admin', element: STATIC_SITE ? <StaticAdmin /> : S(<Admin />) },
      { path: 'coverage', element: S(<Coverage />) },
      { path: 'settings', element: S(<Settings />) },
      { path: 'compare', element: S(<Compare />) },
      { path: '*', element: S(<NotFound />) },
    ],
  },
], { basename });

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
