import {
  Activity,
  ChevronLeft,
  ClipboardCheck,
  LayoutDashboard,
  MapPinned,
  MessageSquareText,
  Store,
  TriangleAlert,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Feedback Explorer', path: '/feedback', icon: MessageSquareText },
  { label: 'Regional Intelligence', path: '/regions', icon: MapPinned },
  { label: 'Emerging Issues', path: '/issues', icon: TriangleAlert },
  { label: 'Department Action Centre', path: '/actions', icon: ClipboardCheck },
]

function Sidebar({ collapsed, mobileOpen, onToggleCollapse, onNavigate }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-[#101b34] text-slate-300 shadow-xl shadow-slate-950/10 transition-all duration-200 lg:translate-x-0 ${
        collapsed ? 'lg:w-[88px]' : ''
      } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      aria-label="Main navigation"
    >
      <div className="flex h-[76px] items-center justify-between border-b border-white/8 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f3a448] text-[#18213a] shadow-lg shadow-orange-950/20">
            <Store size={20} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div className={collapsed ? 'lg:hidden' : ''}>
            <p className="truncate text-[11px] font-bold tracking-[0.16em] text-white">
              SAFFRON
            </p>
            <p className="truncate text-xs text-slate-400">Retail Group</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:flex"
        >
          <ChevronLeft
            size={17}
            className={collapsed ? 'rotate-180' : ''}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 pb-2 pt-7">
        <p
          className={`text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 ${
            collapsed ? 'lg:hidden' : ''
          }`}
        >
          Workspace
        </p>
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard pages">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-white/10 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-white/6 hover:text-slate-100'
              } ${collapsed ? 'lg:justify-center lg:px-0' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className={isActive ? 'text-[#f3a448]' : ''}
                  aria-hidden="true"
                />
                <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
                {isActive && !collapsed && (
                  <span className="ml-auto size-1.5 rounded-full bg-[#f3a448]" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className={`m-3 rounded-xl border border-white/8 bg-white/4 p-3.5 ${collapsed ? 'lg:hidden' : ''}`}>
        <div className="mb-2 flex items-center gap-2">
          <Activity size={15} className="text-[#f3a448]" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-200">
            Data connection
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          CSV-backed overview. Training labels are not predictions.
        </p>
      </div>
      <div className={`border-t border-white/8 px-5 py-4 ${collapsed ? 'lg:px-2' : ''}`}>
        <p className={`text-[10px] text-slate-500 ${collapsed ? 'lg:hidden' : ''}`}>
          VOICE OF STORE <span className="px-1">·</span> v0.1
        </p>
        {collapsed && (
          <p className="hidden text-center text-[10px] text-slate-500 lg:block">
            v0.1
          </p>
        )}
      </div>
    </aside>
  )
}

export default Sidebar
