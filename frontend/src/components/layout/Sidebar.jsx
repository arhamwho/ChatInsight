import { NavLink } from 'react-router-dom'
import { MessageSquareHeart, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { docsHint, navSections, sidebarTagline } from './navConfig'

export default function Sidebar({ open, onClose }) {
  const DocsIcon = docsHint.icon

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px] transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-border bg-white transition-transform duration-300 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-md shadow-brand-600/25">
              <MessageSquareHeart className="h-5 w-5 text-white" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">ChatInsight</p>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Feedback AI</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Close navigation">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {navSections.map((section) => (
            <div key={section.label} className="mb-6">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{section.label}</p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                            isActive
                              ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={cn(
                                'h-[18px] w-[18px] shrink-0 transition-colors',
                                isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600',
                              )}
                              strokeWidth={2}
                            />
                            <span>{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-white p-4 ring-1 ring-brand-100">
            <div className="mb-2 flex items-center gap-2">
              <DocsIcon className="h-4 w-4 text-brand-600" />
              <p className="text-sm font-semibold text-slate-900">{docsHint.title}</p>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">{docsHint.body}</p>
            <p className="mt-3 text-[11px] font-medium leading-snug text-brand-700">{sidebarTagline}</p>
          </div>
        </div>
      </aside>
    </>
  )
}