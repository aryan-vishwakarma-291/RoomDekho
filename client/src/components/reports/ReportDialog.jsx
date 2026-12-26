import { useEffect, useId, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Flag, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { submitReport } from '../../services/api'
import { Button } from '../common/Button'

const REPORT_REASON_OPTIONS = [
  { value: 'fake_listing', label: 'Fake or misleading listing' },
  { value: 'scam_fraud', label: 'Scam or advance-payment fraud' },
  { value: 'wrong_info', label: 'Incorrect rent, photos, or location' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'harassment', label: 'Harassment or abusive behavior' },
  { value: 'other', label: 'Other issue' },
]

export function ReportDialog({
  open,
  targetType = 'listing',
  targetId,
  targetLabel = 'this listing',
  onClose,
}) {
  const { isAuthenticated, getIdToken } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const dialogRef = useRef(null)
  const headingId = useId()
  const reasonId = useId()
  const detailsId = useId()

  const [reason, setReason] = useState('fake_listing')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    if (submitting) return
    setError('')
    setSubmitted(false)
    setReason('fake_listing')
    setDetails('')
    onClose()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setError('')

    const cleanedDetails = details.trim()
    if (reason === 'other' && cleanedDetails.length < 10) {
      setError('Please enter at least 10 characters describing the issue.')
      return
    }
    if (cleanedDetails.length > 1000) {
      setError('Details must be at most 1000 characters.')
      return
    }

    setSubmitting(true)
    try {
      const token = await getIdToken()
      if (!token) {
        throw new Error('Please log in again to submit a report.')
      }
      await submitReport(token, {
        targetType,
        targetId,
        reason,
        details: cleanedDetails,
      })
      setSubmitted(true)
    } catch (err) {
      setError(err?.message || 'Could not submit report. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={handleClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose()
        }
      }}
      className="m-auto w-[min(92dvw,30rem)] max-w-none rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      {open ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Flag className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id={headingId} className="text-lg font-bold text-slate-900">
                  Report {targetType === 'user' ? 'user' : 'listing'}
                </h2>
                <p className="text-xs text-slate-600 line-clamp-1">{targetLabel}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              aria-label="Close report dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {!isAuthenticated ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-700">
                Please log in to submit a moderation report.
              </p>
              <div className="mt-4 flex justify-end gap-2.5">
                <Button variant="outline" size="sm" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    handleClose()
                    navigate('/login', {
                      state: { from: `${location.pathname}${location.search}` },
                    })
                  }}
                >
                  Log in
                </Button>
              </div>
            </div>
          ) : submitted ? (
            <div className="mt-5 space-y-4">
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
              >
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold">Report submitted</p>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                    Thank you for helping keep RoomDekho trustworthy. Our moderation
                    team will review this report.
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button variant="primary" size="sm" onClick={handleClose}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor={reasonId}
                  className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Reason
                </label>
                <select
                  id={reasonId}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value)
                    setError('')
                  }}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
                >
                  {REPORT_REASON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={detailsId}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Details{' '}
                    <span className="font-normal normal-case text-slate-500">
                      {reason === 'other' ? '(required)' : '(optional)'}
                    </span>
                  </label>
                  <span className="text-[11px] tabular-nums text-slate-500">
                    {details.trim().length}/1000
                  </span>
                </div>
                <textarea
                  id={detailsId}
                  rows={4}
                  maxLength={1000}
                  value={details}
                  onChange={(event) => {
                    setDetails(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Share any helpful context for our moderation team."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
                />
              </div>

              {error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClose}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  loading={submitting}
                >
                  Submit report
                </Button>
              </div>
            </form>
          )}
        </div>
      ) : null}
    </dialog>
  )
}
