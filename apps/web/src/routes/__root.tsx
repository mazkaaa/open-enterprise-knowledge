import { Link, Outlet, createRootRoute } from '@tanstack/react-router';

function RootLayout() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <Link
          aria-label="Open Enterprise Knowledge home"
          className="brand"
          to="/"
        >
          <span aria-hidden="true" className="brand-mark" />
          <span className="brand-name">Open Enterprise Knowledge</span>
        </Link>
        <span className="header-note">A foundation for shared understanding</span>
      </header>
      <Outlet />
      <footer className="site-footer">
        <span>Open Enterprise Knowledge</span>
        <span>Built for the knowledge teams already have.</span>
      </footer>
    </div>
  );
}

export const Route = createRootRoute({ component: RootLayout });
