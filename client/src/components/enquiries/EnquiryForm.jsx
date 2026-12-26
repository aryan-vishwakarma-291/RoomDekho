import { useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { createEnquiry } from '../../services/api'
import { validateEnquiryForm } from '../../utils/enquiryValidation'
import { Button } from '../common/Button'

const TODAY_ISO = new Date().toISOString().slice(0, 10)

export function EnquiryForm({ listingId, listingTitle }) {
  const { isAuthenticated, userProfile, profileLoading, getIdToken } = useAuth()
  const location = useLocation()
  const messageId = useId()
  const moveInId = useId()

  const [message, setMessage] = useState('')
  const [preferredMoveIn, setPreferredMoveIn] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [conflictActive, setConflictActive] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    setConflictActive(false)

    const { errors, payload } = validateEnquiryForm({
      message,
      preferredMoveIn,
    })
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const token = await getIdToken()
      if (!token) {
        throw new Error('Please log in again to submit an enquiry.')
      }
      await createEnquiry(token, {
        listingId,
        ...payload,
      })
      setSubmitted(true)
      setMessage('')
      setPreferredMoveIn('')
    } catch (err) {
      if (err?.status === 409 && err?.code === 'ACTIVE_ENQUIRY_EXISTS') {
        setConflictActive(true)
      }
      setSubmitError(err?.message || 'Could not send enquiry. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <h2 className="text-base font-bold text-slate-900">Send an Enquiry</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Ask about room availability, visit timings, or house rules. No payments or
        instant booking — sending an enquiry never reserves or changes listing
        availability automatically.
      </p>

      {!isAuthenticated ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-700">
            Log in with a renter account to send an enquiry for{' '}
            <span className="font-semibold text-slate-900">{listingTitle}</span>.
          </p>
          <Button
            variant="primary"
            size="sm"
            to="/login"
            state={{ from: `${location.pathname}${location.search}` }}
            className="mt-3 w-full"
          >
            Log in to enquire
          </Button>
        </div>
      ) : profileLoading ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Checking account permissions...</span>
        </div>
      ) : userProfile?.role !== 'renter' ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          Enquiries can only be submitted from renter accounts. Property owners can
          manage incoming enquiries from the{' '}
          <Link
            to="/owner/dashboard"
            className="font-semibold text-brand-700 hover:underline"
          >
            Owner Dashboard
          </Link>
          .
        </div>
      ) : submitted ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold">Enquiry sent successfully</p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                The property owner can now review your enquiry and update its
                status.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            to="/enquiries"
            className="mt-3 w-full border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100"
          >
            View My Enquiries
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={messageId}
                className="text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Message
              </label>
              <span className="text-[11px] tabular-nums text-slate-500">
                {message.trim().length}/1000
              </span>
            </div>
            <textarea
              id={messageId}
              rows={4}
              value={message}
              onChange={(event) => {
                setMessage(event.target.value)
                if (fieldErrors.message) {
                  setFieldErrors((prev) => ({ ...prev, message: '' }))
                }
              }}
              placeholder="Hi, I am interested in this property. Could we schedule a visit or confirm what is included?"
              className={`mt-1.5 w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 ${
                fieldErrors.message ? 'border-rose-400' : 'border-slate-300'
              }`}
              aria-invalid={Boolean(fieldErrors.message)}
            />
            {fieldErrors.message ? (
              <p className="mt-1 text-xs font-medium text-rose-700">
                {fieldErrors.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor={moveInId}
              className="text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Preferred move-in date{' '}
              <span className="font-normal normal-case text-slate-500">
                (optional)
              </span>
            </label>
            <input
              id={moveInId}
              type="date"
              min={TODAY_ISO}
              value={preferredMoveIn}
              onChange={(event) => {
                setPreferredMoveIn(event.target.value)
                if (fieldErrors.preferredMoveIn) {
                  setFieldErrors((prev) => ({ ...prev, preferredMoveIn: '' }))
                }
              }}
              className={`mt-1.5 min-h-10 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-600 ${
                fieldErrors.preferredMoveIn ? 'border-rose-400' : 'border-slate-300'
              }`}
            />
            {fieldErrors.preferredMoveIn ? (
              <p className="mt-1 text-xs font-medium text-rose-700">
                {fieldErrors.preferredMoveIn}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
              {conflictActive ? (
                <Link
                  to="/enquiries"
                  className="mt-2 inline-block font-semibold text-brand-700 hover:underline"
                >
                  Open My Enquiries →
                </Link>
              ) : null}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{submitting ? 'Sending enquiry...' : 'Send enquiry'}</span>
          </Button>
        </form>
      )}
    </div>
  )
}
