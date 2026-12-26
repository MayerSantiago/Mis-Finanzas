'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Cuenta, PagoProgramado } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DialogFooter } from '@/components/ui/dialog'
import { CampoLista, CampoMonto, MensajeError } from './campos'

interface Props {
  pago: PagoProgramado
  cuentas: Cuenta[]
  hoy: string
  onClose: () => void
}

export function PagarForm({ pago, cuentas, hoy, onClose }: Props) {
  const router = useRouter()
  const [monto, setMonto] = useState(String(pago.monto))
  const [fecha, setFecha] = useState(hoy)
  const [cuenta, setCuenta] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function pagar(e: React.FormEvent) {
    e.preventDefault()
    if (!(Number(monto) > 0)) return setError('Ingresa un monto mayor que cero.')
    if (!fecha) return setError('Ingresa la fecha del pago.')
    setLoading(true)
    setError('')
    const { error } = await createClient().rpc('pagar_programado', {
      p_id: pago.id, p_monto: Number(monto), p_fecha: fecha, p_account_id: cuenta || null,
    })
    setLoading(false)
    if (error) return setError(error.message)
    onClose()
    router.refresh()
  }

  return (
    <form onSubmit={pagar} className="space-y-4 pt-1">
      <p className="text-xs text-gray-500">
        Se registrará como egreso en Movimientos.{' '}
        {pago.frecuencia_meses
          ? 'Lo separado vuelve a cero y se programa el siguiente pago con el mismo valor previsto.'
          : 'Como es de una sola vez, saldrá de esta lista.'}
      </p>
      <CampoMonto id="pagado" label="Valor pagado (COP)" value={monto} onChange={setMonto} />
      <div className="space-y-1.5">
        <Label htmlFor="fecha-pago">Fecha del pago</Label>
        <Input id="fecha-pago" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
      </div>
      <CampoLista id="cuenta" label="Cuenta / medio de pago" value={cuenta} onChange={setCuenta}>
        <option value="">Sin cuenta</option>
        {cuentas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
      </CampoLista>
      <MensajeError>{error}</MensajeError>
      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={loading}>Registrar pago</Button>
      </DialogFooter>
    </form>
  )
}
