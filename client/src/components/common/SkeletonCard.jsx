export function SkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card animate-pulse"
      aria-hidden="true"
    >
      <div className="aspect-[16/10] w-full bg-slate-200" />
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-28 rounded-md bg-slate-200" />
          <div className="h-5 w-20 rounded-full bg-slate-200" />
        </div>
        <div className="h-5 w-3/4 rounded-md bg-slate-200" />
        <div className="h-4 w-1/2 rounded-md bg-slate-200" />
        <div className="flex gap-2 pt-2">
          <div className="h-6 w-16 rounded-full bg-slate-100" />
          <div className="h-6 w-14 rounded-full bg-slate-100" />
          <div className="h-6 w-20 rounded-full bg-slate-100" />
        </div>
      </div>
    </div>
  )
}
