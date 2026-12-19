import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

const VARIANT_CLASSES = {
  primary:
    'bg-brand-600 text-white border-transparent hover:bg-brand-700 active:bg-brand-800 shadow-xs',
  secondary:
    'bg-brand-50 text-brand-800 border-brand-200 hover:bg-brand-100 active:bg-brand-200',
  outline:
    'bg-white text-slate-800 border-slate-300 hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100',
  ghost:
    'bg-transparent text-slate-700 border-transparent hover:bg-slate-100 hover:text-slate-900',
  inverted:
    'bg-white text-brand-900 border-transparent hover:bg-brand-50 active:bg-brand-100 shadow-xs',
  danger:
    'bg-rose-600 text-white border-transparent hover:bg-rose-700 active:bg-rose-800 shadow-xs',
}

const SIZE_CLASSES = {
  sm: 'min-h-9 px-3.5 py-1.5 text-sm rounded-lg gap-1.5',
  md: 'min-h-11 px-4.5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'min-h-12 px-6 py-3 text-base rounded-xl gap-2',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const classes = [
    'inline-flex items-center justify-center border font-semibold transition-colors duration-150',
    'disabled:opacity-60 disabled:cursor-not-allowed',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  ].join(' ')

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : null}
      {children}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    )
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...props}
    >
      {content}
    </button>
  )
}
