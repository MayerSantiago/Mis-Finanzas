'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatCOP } from '@/lib/format'
import { FRECUENCIAS, calcularPlan, formatFecha } from '@/lib/pagos'
import type { AhorroPago, Categoria, Cuenta, PagoProgramado } from '@/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react'
import { MensajeError } from './campos'
import { PagoForm } from './pago-form'
import { SepararForm } from './separar-form'
import { PagarForm } from './pagar-form'

interface Props {
  pagos: PagoProgramado[]
  ahorros: AhorroPago[]
  categorias: Categoria[]
  cuentas: Cuenta[]
  hoy: string
}

type Modal = { tipo: 'crear' } | { tipo: 'editar' | 'separar' | 'pagar'; id: string }

export function PagosClient({ pagos, ahorros, categorias, cuentas, hoy }: Props) {
  const router = useRouter()
  const [modal, setModal] = useState<Modal | null>(null)
  const [borrar, setBorrar] = useState<PagoProgramado | null>(null)
  const [error, setError] = useState('')

  const items = pagos.map(pago => {
    const propios = ahorros.filter(a => a.payment_id === pago.id)
    return { pago, ahorros: propios, plan: calcularPlan(pago, propios, hoy) }
  })
  const cuotaTotal = items.reduce((s, i) => s + i.plan.cuota, 0)
  const pendienteTotal = items.reduce((s, i) => s + i.plan.pendienteMes, 0)
  const separadoTotal = items.reduce((s, i) => s + i.plan.separado, 0)

  const elegido = modal && modal.tipo !== 'crear' ? items.find(i => i.pago.id === modal.id) : undefined
  const cerrar = () => setModal(null)

  async function eliminar() {
    if (!borrar) return
    setError('')
    const { error } = await createClient().from('scheduled_payments').delete().eq('id', borrar.id)
    setBorrar(null)
    if (error) return setError(error.message)
    router.refresh()
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Pagos programados</h1>
          <p className="text-sm text-gray-500">Separa cada mes y llega con la plata lista</p>
        </div>
        <Button onClick={() => setModal({ tipo: 'crear' })} className="bg-emerald-600 hover:bg-emerald-700 gap-1.5">
          <Plus className="h-4 w-4" /> Nuevo
        </Button>
      </div>

      <MensajeError>{error}</MensajeError>

      {items.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <CalendarClock className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium text-sm">Sin pagos programados</p>
          <p className="text-xs mt-1">Agrega el SOAT, el impuesto vehicular, la tecnomecánica…</p>
        </div>
      ) : (
        <>
          <section className="bg-emerald-50 rounded-2xl p-4">
            <p className="text-xs text-emerald-800">
              {pendienteTotal > 0 ? 'Este mes te falta separar' : 'Este mes ya separaste lo necesario'}
            </p>
            <p className="text-2xl font-bold text-emerald-800">{formatCOP(pendienteTotal)}</p>
            <p className="text-xs text-emerald-800 mt-1">
              Meta del mes: {formatCOP(cuotaTotal)} · Separado en total: {formatCOP(separadoTotal)}
            </p>
          </section>

          <div className="space-y-3">
            {items.map(({ pago, plan }) => {
              const pct = Math.min(100, Math.floor((plan.separado / pago.monto) * 100))
              const frecuencia = FRECUENCIAS.find(f => f.meses === pago.frecuencia_meses)?.label
                ?? `Cada ${pago.frecuencia_meses} meses`
              return (
                <article key={pago.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-sm font-semibold text-gray-900 truncate">{pago.nombre}</h2>
                      <p className={`text-xs ${plan.vencido ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                        {plan.vencido ? 'Venció el' : 'Vence el'} {formatFecha(pago.fecha_vencimiento)} · {frecuencia}
                      </p>
                    </div>
                    <button onClick={() => setModal({ tipo: 'editar', id: pago.id })} aria-label={`Editar ${pago.nombre}`}
                      className="p-2 -m-1 rounded-lg text-gray-500 hover:bg-gray-100">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => setBorrar(pago)} aria-label={`Eliminar ${pago.nombre}`}
                      className="p-2 -m-1 ml-0 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-gray-600 mb-1">
                      <span>Separado</span>
                      <span><b className="text-gray-900">{formatCOP(plan.separado)}</b> de {formatCOP(pago.monto)}</span>
                    </div>
                    <div role="progressbar" aria-label={`Separado para ${pago.nombre}`} aria-valuemin={0} aria-valuemax={100}
                      aria-valuenow={pct} className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <p className="text-sm text-gray-700">
                    {plan.falta === 0 ? 'Ya tienes todo lo necesario para este pago.' : (
                      <>
                        Separa <b>{formatCOP(plan.cuota)}</b>{' '}
                        {plan.meses === 1 ? 'este mes' : `al mes durante ${plan.meses} meses`}
                        {plan.pendienteMes === 0
                          ? ' · mes cubierto ✓'
                          : plan.pendienteMes < plan.cuota && ` · te faltan ${formatCOP(plan.pendienteMes)} este mes`}
                      </>
                    )}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="lg" onClick={() => setModal({ tipo: 'separar', id: pago.id })}>Separar</Button>
                    <Button variant="outline" size="lg" onClick={() => setModal({ tipo: 'pagar', id: pago.id })}>Ya lo pagué</Button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <Dialog open={!!modal} onOpenChange={v => { if (!v) cerrar() }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="pr-8">
              {modal?.tipo === 'crear' && 'Nuevo pago programado'}
              {modal?.tipo === 'editar' && 'Editar pago programado'}
              {modal?.tipo === 'separar' && `Separar para ${elegido?.pago.nombre ?? ''}`}
              {modal?.tipo === 'pagar' && `Pagar ${elegido?.pago.nombre ?? ''}`}
            </DialogTitle>
          </DialogHeader>
          {modal?.tipo === 'crear' && <PagoForm pago={null} categorias={categorias} onClose={cerrar} />}
          {modal?.tipo === 'editar' && elegido && <PagoForm pago={elegido.pago} categorias={categorias} onClose={cerrar} />}
          {modal?.tipo === 'separar' && elegido && <SepararForm {...elegido} hoy={hoy} onClose={cerrar} />}
          {modal?.tipo === 'pagar' && elegido && <PagarForm pago={elegido.pago} cuentas={cuentas} hoy={hoy} onClose={cerrar} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!borrar} onOpenChange={v => { if (!v) setBorrar(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar {borrar?.nombre}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará también el registro de lo que has separado. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={eliminar} className="bg-red-600 hover:bg-red-700">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
