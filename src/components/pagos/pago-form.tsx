'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { FRECUENCIAS } from '@/lib/pagos'
import type { Categoria, PagoProgramado } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DialogFooter } from '@/components/ui/dialog'
import { CampoLista, CampoMonto, MensajeError } from './campos'

const SUGERENCIAS = ['SOAT', 'Impuesto vehicular', 'Tecnomecánica', 'Impuesto predial']

interface Props {
  pago: PagoProgramado | null
  categorias: Categoria[]
  onClose: () => void
}

export function PagoForm({ pago, categorias, onClose }: Props) {
  const router = useRouter()
  const [nombre, setNombre] = useState(pago?.nombre ?? '')
  const [monto, setMonto] = useState(pago?.monto.toString() ?? '')
  const [fecha, setFecha] = useState(pago?.fecha_vencimiento ?? '')
  const [frecuencia, setFrecuencia] = useState(pago ? String(pago.frecuencia_meses ?? '') : '12')
  const [categoria, setCategoria] = useState(pago?.category_id ?? '')
  const [ahorro, setAhorro] = useState(pago?.ahorro_inicial ? String(pago.ahorro_inicial) : '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) return setError('Escribe el nombre del pago.')
    if (!(Number(monto) > 0)) return setError('Ingresa un monto mayor que cero.')
    if (!fecha) return setError('Ingresa la fecha en que debes pagar.')
    if (Number(ahorro) < 0) return setError('Lo separado no puede ser negativo.')

    setLoading(true)
    setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return setError('Tu sesión expiró. Vuelve a iniciar sesión.')
    }

    const payload = {
      user_id: user.id,
      nombre: nombre.trim(),
      monto: Number(monto),
      fecha_vencimiento: fecha,
      dia_vencimiento: pago?.fecha_vencimiento === fecha ? pago.dia_vencimiento : Number(fecha.split('-')[2]),
      frecuencia_meses: frecuencia ? Number(frecuencia) : null,
      category_id: categoria || null,
      ahorro_inicial: Number(ahorro),
    }
    const { error } = pago
      ? await supabase.from('scheduled_payments').update(payload).eq('id', pago.id).select().single()
      : await supabase.from('scheduled_payments').insert(payload)
    setLoading(false)
    if (error) return setError(error.message)
    onClose()
    router.refresh()
  }

  return (
    <form onSubmit={guardar} className="space-y-4 pt-1">
      <div className="space-y-1.5">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" placeholder="Ej: SOAT" value={nombre} onChange={e => setNombre(e.target.value)} />
        {!pago && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {SUGERENCIAS.map(s => (
              <button key={s} type="button" onClick={() => setNombre(s)}
                className="text-xs px-2.5 py-1.5 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <CampoMonto id="monto" label="Valor a pagar (COP)" value={monto} onChange={setMonto} />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5 min-w-0">
          <Label htmlFor="fecha">Próximo pago</Label>
          <Input id="fecha" type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
        </div>
        <CampoLista id="frecuencia" label="Se repite" value={frecuencia} onChange={setFrecuencia}>
          {FRECUENCIAS.map(f => <option key={f.label} value={f.meses ?? ''}>{f.label}</option>)}
        </CampoLista>
      </div>

      <CampoMonto id="ahorro" label="Ya tenía separado (opcional)" value={ahorro} onChange={setAhorro} />

      <CampoLista id="categoria" label="Categoría" value={categoria} onChange={setCategoria}>
        <option value="">Sin categoría</option>
        {categorias.map(c => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}
      </CampoLista>

      <MensajeError>{error}</MensajeError>
      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" disabled={loading}>
          {loading ? 'Guardando…' : 'Guardar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
