'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatCOP } from '@/lib/format'
import { formatFecha, type PlanPago } from '@/lib/pagos'
import type { AhorroPago, PagoProgramado } from '@/types'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Trash2 } from 'lucide-react'
import { CampoMonto, MensajeError } from './campos'

interface Props {
  pago: PagoProgramado
  plan: PlanPago
  ahorros: AhorroPago[]
  hoy: string
  onClose: () => void
}

export function SepararForm({ pago, plan, ahorros, hoy, onClose }: Props) {
  const router = useRouter()
  const [monto, setMonto] = useState(plan.pendienteMes > 0 ? String(plan.pendienteMes) : '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (!(Number(monto) > 0)) return setError('Ingresa un monto mayor que cero.')
    setLoading(true)
    setError('')
    const { error } = await createClient().from('scheduled_payment_savings')
      .insert({ user_id: pago.user_id, payment_id: pago.id, monto: Number(monto), fecha: hoy })
    setLoading(false)
    if (error) return setError(error.message)
    onClose()
    router.refresh()
  }

  async function quitar(id: string) {
    setLoading(true)
    setError('')
    const { error } = await createClient().from('scheduled_payment_savings').delete().eq('id', id)
    setLoading(false)
    if (error) return setError(error.message)
    router.refresh()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 pt-1">
      <p className="text-xs text-gray-500">
        Llevas {formatCOP(plan.separado)} de {formatCOP(pago.monto)}. Separar no cuenta como gasto; el gasto se registra cuando pagues.
      </p>
      <CampoMonto id="separar" label="Monto que separas hoy (COP)" value={monto} onChange={setMonto} />

      {ahorros.length > 0 && (
        <ul className="divide-y divide-gray-100 border border-gray-100 rounded-lg">
          {ahorros.map(a => (
            <li key={a.id} className="flex items-center gap-2 px-3 py-1.5 text-xs text-gray-600">
              <span className="flex-1">{formatFecha(a.fecha)}</span>
              <span>{formatCOP(a.monto)}</span>
              <button type="button" onClick={() => quitar(a.id)} disabled={loading}
                aria-label={`Quitar ${formatCOP(a.monto)}`} className="p-2 text-gray-400 hover:text-red-500">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <MensajeError>{error}</MensajeError>
      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose}>Cerrar</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={loading}>Separar</Button>
      </DialogFooter>
    </form>
  )
}
