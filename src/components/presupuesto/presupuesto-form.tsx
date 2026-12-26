'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatCOP } from '@/lib/format'
import type { Presupuesto } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DialogFooter } from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'

interface Props {
  anio: number
  categoryId: string | null
  actual: Presupuesto | undefined
  onClose: () => void
}

export function PresupuestoForm({ anio, categoryId, actual, onClose }: Props) {
  const router = useRouter()
  const [mensual, setMensual] = useState(actual?.monto_mensual?.toString() ?? '')
  const [anual, setAnual] = useState(actual?.monto_anual?.toString() ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    const montoMensual = mensual ? Number(mensual) : null
    const montoAnual = anual ? Number(anual) : null

    if (montoMensual === null && montoAnual === null) {
      return setError('Ingresa el máximo mensual, el anual o ambos.')
    }
    if ([montoMensual, montoAnual].some(m => m !== null && !(m > 0))) {
      return setError('Los montos deben ser mayores que cero.')
    }
    if (montoMensual !== null && montoAnual !== null && montoAnual < montoMensual) {
      return setError('El máximo anual no puede ser menor que el mensual.')
    }

    setLoading(true)
    setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return setError('Tu sesión expiró. Vuelve a iniciar sesión.')
    }

    const montos = { monto_mensual: montoMensual, monto_anual: montoAnual }
    const { error } = actual
      ? await supabase.from('budgets').update(montos).eq('id', actual.id).select().single()
      : await supabase.from('budgets').insert({ ...montos, user_id: user.id, anio, category_id: categoryId })
    terminar(error)
  }

  async function quitar() {
    if (!actual) return
    setLoading(true)
    setError('')
    const { error } = await createClient().from('budgets').delete().eq('id', actual.id)
    terminar(error)
  }

  function terminar(error: { message: string } | null) {
    setLoading(false)
    if (error) return setError(error.message)
    onClose()
    router.refresh()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 pt-1">
      <div className="space-y-1.5">
        <Label htmlFor="mensual">Máximo por mes (COP)</Label>
        <Input id="mensual" type="number" inputMode="decimal" min="0" step="any" placeholder="Sin límite"
          value={mensual} onChange={e => setMensual(e.target.value)} />
        {mensual && <p className="text-xs text-gray-500">{formatCOP(Number(mensual))} cada mes</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="anual">Máximo en {anio} (COP)</Label>
        <Input id="anual" type="number" inputMode="decimal" min="0" step="any" placeholder="Sin límite"
          value={anual} onChange={e => setAnual(e.target.value)} />
        {anual && <p className="text-xs text-gray-500">{formatCOP(Number(anual))} en el año</p>}
        {Number(mensual) > 0 && Number(anual) !== Number(mensual) * 12 && (
          <button type="button" onClick={() => setAnual(String(Number(mensual) * 12))}
            className="text-xs font-medium text-emerald-700 underline underline-offset-2 py-1">
            Usar mensual × 12 ({formatCOP(Number(mensual) * 12)})
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg p-3">{error}</div>
      )}

      <DialogFooter className="pt-2">
        {actual && (
          <Button type="button" variant="destructive" onClick={quitar} disabled={loading} className="sm:mr-auto">
            Quitar límite
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Guardar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
