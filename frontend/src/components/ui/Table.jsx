import { cn } from '../../lib/utils'

export function Table({ className, children }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className={cn('w-full min-w-[640px] text-left text-sm', className)}>{children}</table>
    </div>
  )
}

export function THead({ children }) {
  return <thead className="border-b border-border bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">{children}</thead>
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-border bg-white">{children}</tbody>
}

export function TR({ children, className, onClick }) {
  return (
    <tr
      className={cn(onClick && 'cursor-pointer hover:bg-slate-50', className)}
      onClick={onClick}
    >
      {children}
    </tr>
  )
}

export function TH({ children, className }) {
  return <th className={cn('px-4 py-3 font-semibold', className)}>{children}</th>
}

export function TD({ children, className }) {
  return <td className={cn('px-4 py-3 text-slate-700', className)}>{children}</td>
}