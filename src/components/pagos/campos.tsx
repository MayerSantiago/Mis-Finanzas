import { formatCOP } from '@/lib/format'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CampoMonto({ id, label, value, onChange, placeholder = '0' }: {
  id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" inputMode="decimal" min="0" step="any" placeholder={placeholder}
        value={value} onChange={e => onChange(e.target.value)} />
      {value && <p className="text-xs text-gray-500">{formatCOP(Number(value))}</p>}
    </div>
  )
}

export function CampoLista({ id, label, value, onChange, children }: {
  id: string; label: string; value: string; onChange: (v: string) => void; children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} onChange={e => onChange(e.target.value)}
        className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base md:text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
        {children}
      </select>
    </div>
  )
}

export function MensajeError({ children }: { children: string }) {
  if (!children) return null
  return <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg p-3">{children}</div>
}
