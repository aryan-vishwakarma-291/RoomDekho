import { Footer } from './Footer'
import { Navbar } from './Navbar'

export function Layout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
