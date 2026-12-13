import { Link } from 'react-router-dom';
import { useTitle } from '../lib/hooks.js';

export default function NotFound() {
  useTitle('Not found');
  return (
    <div className="py-20 text-center">
      <div className="text-6xl font-semibold text-ink-600">404</div>
      <h1 className="text-xl font-semibold mt-3">This page has been lost to the Snap.</h1>
      <p className="text-ink-400 mt-1">The link may be wrong, or the page may have moved.</p>
      <div className="flex gap-2 justify-center mt-6">
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
        <Link to="/search" className="btn">
          Search
        </Link>
      </div>
    </div>
  );
}
