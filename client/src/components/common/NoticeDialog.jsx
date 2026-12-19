import { useEffect, useId, useRef } from 'react'
import { Info, X } from 'lucide-react'
import { Badge } from './Badge'
import { Button } from './Button'

export function NoticeDialog({ notice, onClose }) {
  const dialogRef = useRef(null)
  const headingId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (notice && !dialog.open) {
      dialog.showModal()
    } else if (!notice && dialog.open) {
      dialog.close()
    }
  }, [notice])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="m-auto w-[min(92dvw,28rem)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      {notice ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Info className="h-5 w-5" aria-hidden="true" />
              </div>
              <Badge tone="amber">{notice.phase || 'Phase 1 Preview'}</Badge>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notice"
              autoFocus
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <h2 id={headingId} className="mt-4 text-xl font-bold text-slate-900">
            {notice.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {notice.message}
          </p>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="primary" onClick={onClose}>
              Got it
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
