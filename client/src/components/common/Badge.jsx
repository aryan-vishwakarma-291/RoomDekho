import { CheckCircle2, Clock3, XCircle } from 'lucide-react'

const TONE_CLASSES = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paused: 'bg-amber-50 text-amber-800 border-amber-200',
  occupied: 'bg-rose-50 text-rose-700 border-rose-200',
  brand: 'bg-brand-50 text-brand-700 border-brand-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  neutral: 'bg-white/95 text-slate-700 border-slate-200',
  subtle: 'bg-slate-100 text-slate-700 border-slate-200',
}

const STATUS_ICONS = {
  available: CheckCircle2,
  paused: Clock3,
  occupied: XCircle,
}

export function Badge({
  children,
  tone = 'neutral',
  showStatusIcon = false,
  className = '',
}) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.neutral
  const StatusIcon = showStatusIcon ? STATUS_ICONS[tone] : null

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-none whitespace-nowrap ${toneClass} ${className}`}
    >
      {StatusIcon ? (
        <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </span>
  )
}
