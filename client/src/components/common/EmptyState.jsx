import { SearchX } from 'lucide-react'
import { Button } from './Button'

export function EmptyState({
  icon: Icon = SearchX,
  title = 'No listings found',
  description = 'Try clearing a filter or searching another city or locality.',
  actionLabel,
  onAction,
  actionTo,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      {actionLabel ? (
        <div className="mt-6">
          <Button
            variant="secondary"
            onClick={onAction}
            to={actionTo}
          >
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
