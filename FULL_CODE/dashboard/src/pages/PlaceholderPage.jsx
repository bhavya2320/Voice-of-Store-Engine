import { ArrowLeft, Construction } from 'lucide-react'
import { Link } from 'react-router-dom'

function PlaceholderPage({ title }) {
  return (
    <section className="flex min-h-[calc(100vh-150px)] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-slate-200/80 bg-white px-8 py-10 text-center shadow-[0_2px_8px_rgba(15,23,42,0.035)]">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#5268a5]">
          <Construction size={22} aria-hidden="true" />
        </div>
        <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.17em] text-[#5268a5]">
          Coming next
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          This section is part of the dashboard navigation. Its detailed
          workflows will be added in a later phase.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#101b34] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#202d4d]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to overview
        </Link>
      </div>
    </section>
  )
}

export default PlaceholderPage
