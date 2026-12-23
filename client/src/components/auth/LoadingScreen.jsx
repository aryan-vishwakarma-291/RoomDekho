import { Loader2 } from 'lucide-react'

export function LoadingScreen({ message = 'Checking your session...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[55dvh] flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-600">{message}</p>
    </div>
  )
}
