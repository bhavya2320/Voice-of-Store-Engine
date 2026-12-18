import { Bell, Menu, Search } from 'lucide-react'

function Topbar({ onOpenMenu }) {
  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-7 xl:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenMenu}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          <Menu size={18} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            Voice of Store
          </p>
          <p className="hidden text-[11px] text-slate-500 sm:block">
            Saffron Retail Group
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <label className="relative hidden w-[min(34vw,310px)] md:block">
          <span className="sr-only">Search feedback and issues</span>
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            placeholder="Search feedback, issues..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50"
          />
        </label>
        <button
          type="button"
          aria-label="Notifications (prototype)"
          className="relative flex size-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
          <span className="absolute right-[9px] top-[8px] size-1.5 rounded-full bg-[#e49a42]" />
        </button>
        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
          <div className="flex size-9 items-center justify-center rounded-full bg-[#e9edf7] text-[11px] font-bold text-[#34476e]">
            DU
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-semibold text-slate-800">Demo user</p>
            <p className="mt-1 text-[10px] text-slate-500">Retail operations</p>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Topbar
