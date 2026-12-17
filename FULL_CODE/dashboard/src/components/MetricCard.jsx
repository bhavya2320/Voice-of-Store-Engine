function MetricCard({ label, value, detail, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
  }

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.035)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-[27px] font-semibold tracking-[-0.04em] text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
        >
          <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
        </div>
      </div>
      <div className="mt-3 border-t border-slate-100 pt-3">
        <span className="text-[11px] text-slate-500">{detail}</span>
      </div>
    </article>
  )
}

export default MetricCard
