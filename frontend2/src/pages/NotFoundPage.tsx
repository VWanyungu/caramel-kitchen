import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="page flex min-h-[100dvh] flex-col items-center justify-center bg-canvas text-center font-sans">
      <p className="eyebrow">404</p>
      <h1 className="page-title">Page not found</h1>
      <p className="mt-4 text-sm text-muted">The page you are looking for does not exist or has moved.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm font-semibold">
        <Link to="/" className="rounded-full bg-caramel px-6 py-2.5 text-white transition-colors hover:bg-caramel/90">
          Back home
        </Link>
        <Link to="/browse" className="text-caramel hover:underline">
          Browse recipes
        </Link>
      </div>
    </main>
  )
}
