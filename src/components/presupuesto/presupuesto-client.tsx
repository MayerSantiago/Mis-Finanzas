'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatCOP } from '@/lib/format'
import {
  SIN_CATEGORIA, estadoPresupuesto, sumar, totalPorMes,
  type EstadoPresupuesto, type GastosPorCategoria,
} from '@/lib/presupuesto'
import type { AhorroPago, Categoria, PagoProgramado, Presupuesto } from '@/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { InformePresupuesto } from './informe'
import { PresupuestoForm } from './presupuesto-form'
import { AlertTriangle, ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

const ESTILO: Record<EstadoPresupuesto, { barra: string; texto: string }> = {
  ok:       { barra: 'bg-emerald-500', texto: 'text-gray-500' },
  alerta:   { barra: 'bg-amber-500',   texto: 'text-amber-700' },
  excedido: { barra: 'bg-red-500',     texto: 'text-red-600' },
}

function Medidor({ label, gastado, limite }: { label: string; gastado: number; limite: number | null }) {
  if (limite === null) {
    return (
      <div className="flex justify-between text-xs text-gray-500">
        <span>{label}</span>
        <span>{formatCOP(gastado)} · sin límite</span>
      </div>
    )
  }
  const estilo = ESTILO[estadoPresupuesto(gastado, limite)]
  const pct = Math.floor((gastado / limite) * 100)
  const restante = limite - gastado
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-2 text-xs text-gray-600 mb-1">
        <span>{label}</span>
        <span><b className="text-gray-900">{formatCOP(gastado)}</b> de {formatCOP(limite)}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.min(pct, 100)} className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-full rounded-full ${estilo.barra}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <p className={`text-xs mt-1 ${estilo.texto}`}>
        {pct}% · {restante >= 0 ? `Te quedan ${formatCOP(restante)}` : `Te pasaste por ${formatCOP(-restante)}`}
      </p>
    </div>
  )
}

interface Props {
  anio: number
  mesInicial: number
  presupuestos: Presupuesto[]
  categorias: Categoria[]
  gastos: GastosPorCategoria
  pagos: PagoProgramado[]
  ahorros: AhorroPago[]
  hoy: string
}

export function PresupuestoClient({ anio, mesInicial, presupuestos, categorias, gastos, pagos, ahorros, hoy }: Props) {
  const [mes, setMes] = useState(mesInicial)
  const [open, setOpen] = useState(false)
  // Categoría en edición; null = límite general
  const [editando, setEditando] = useState<Categoria | null>(null)

  const limitePorCategoria = new Map(presupuestos.map(p => [p.category_id, p]))
  const general = limitePorCategoria.get(null)
  const totales = totalPorMes(gastos)

  const conLimite = categorias.filter(c => limitePorCategoria.has(c.id))
  const sinLimite = categorias.filter(c => c.tipo === 'egreso' && !limitePorCategoria.has(c.id))
  const gastoSinCategoria = gastos[SIN_CATEGORIA]?.[mes] ?? 0

  const limites = conLimite.map(c => limitePorCategoria.get(c.id)!)
  const sumaMensual = limites.reduce((s, p) => s + (p.monto_mensual ?? 0), 0)
  const sumaAnual = limites.reduce((s, p) => s + (p.monto_anual ?? 0), 0)
  const soloAnual = limites.filter(p => p.monto_mensual === null).length
  const porAsignar = general?.monto_mensual ? general.monto_mensual - sumaMensual : null

  // Avisos del mes elegido y del año
  const avisos: { texto: string; estado: EstadoPresupuesto }[] = []
  function revisar(nombre: string, p: Presupuesto, delMes: number, delAnio: number) {
    const revisiones: [string, number, number | null][] = [
      [MESES[mes].toLowerCase(), delMes, p.monto_mensual],
      [String(anio), delAnio, p.monto_anual],
    ]
    for (const [periodo, gastado, limite] of revisiones) {
      if (limite === null) continue
      const estado = estadoPresupuesto(gastado, limite)
      if (estado === 'ok') continue
      avisos.push({
        estado,
        texto: estado === 'excedido'
          ? `${nombre}: superaste el límite de ${periodo}`
          : `${nombre}: vas en ${Math.floor((gastado / limite) * 100)}% del límite de ${periodo}`,
      })
    }
  }
  if (general) revisar('Gasto total', general, totales[mes], sumar(totales))
  for (const c of conLimite) {
    revisar(c.nombre, limitePorCategoria.get(c.id)!, gastos[c.id]?.[mes] ?? 0, sumar(gastos[c.id]))
  }
  avisos.sort((a, b) => Number(b.estado === 'excedido') - Number(a.estado === 'excedido'))

  function abrir(c: Categoria | null) {
    setEditando(c)
    setOpen(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Presupuesto</h1>
          <p className="text-sm text-gray-500">Se compara con tus egresos registrados</p>
        </div>
        <div className="flex items-center gap-1">
          <Link href={`/presupuesto?anio=${anio - 1}`} aria-label="Año anterior" className="p-2 rounded-lg text-gray-500 hover:bg-gray-100">
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="font-semibold text-gray-800">{anio}</span>
          <Link href={`/presupuesto?anio=${anio + 1}`} aria-label="Año siguiente" className="p-2 rounded-lg text-gray-500 hover:bg-gray-100">
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 shadow-sm p-1">
        <button onClick={() => setMes(m => m - 1)} disabled={mes === 0} aria-label="Mes anterior"
          className="p-2.5 rounded-xl text-gray-500 hover:bg-gray-100 disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-gray-800">{MESES[mes]}</span>
        <button onClick={() => setMes(m => m + 1)} disabled={mes === 11} aria-label="Mes siguiente"
          className="p-2.5 rounded-xl text-gray-500 hover:bg-gray-100 disabled:opacity-30">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <Tabs defaultValue="limites">
        <TabsList className="w-full mb-4">
          <TabsTrigger value="limites" className="flex-1">Límites</TabsTrigger>
          <TabsTrigger value="informe" className="flex-1">Informe</TabsTrigger>
        </TabsList>
        <TabsContent value="informe">
          <InformePresupuesto anio={anio} mes={mes} meses={MESES} categorias={categorias}
            limites={limitePorCategoria} gastos={gastos} pagos={pagos} ahorros={ahorros} hoy={hoy} />
        </TabsContent>
        <TabsContent value="limites" className="space-y-5">
          {conLimite.length > 0 && (
            <section className="bg-emerald-50 text-emerald-800 rounded-2xl p-4">
              <h2 className="text-xs">Total presupuestado al mes</h2>
              <p className="text-2xl font-bold">{formatCOP(sumaMensual)}</p>
              <p className="text-xs mt-1">
                Suma de tus categorías · Límites anuales: {formatCOP(sumaAnual)}
              </p>
              {porAsignar !== null && (
                <p className={`text-xs mt-1 ${porAsignar < 0 ? 'text-red-600 font-medium' : ''}`}>
                  {porAsignar < 0
                    ? `Supera por ${formatCOP(-porAsignar)} tu límite mensual de gasto total`
                    : `Te quedan ${formatCOP(porAsignar)} por repartir de tu límite mensual de gasto total`}
                </p>
              )}
              {soloAnual > 0 && (
                <p className="text-xs mt-1">
                  {soloAnual === 1 ? '1 categoría solo tiene' : `${soloAnual} categorías solo tienen`} límite anual, sin sumar aquí.
                </p>
              )}
            </section>
          )}

          {avisos.length > 0 && (
            <ul className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-2">
              {avisos.map(a => (
                <li key={a.texto} className={`flex items-start gap-2 text-sm ${ESTILO[a.estado].texto}`}>
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> {a.texto}
                </li>
              ))}
            </ul>
          )}

          <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800 text-sm">Gasto total</h2>
              <Button size="sm" variant="outline" onClick={() => abrir(null)}>
                {general ? <><Pencil /> Editar</> : <><Plus /> Definir límite</>}
              </Button>
            </div>
            <Medidor label={MESES[mes]} gastado={totales[mes]} limite={general?.monto_mensual ?? null} />
            <Medidor label={`Año ${anio}`} gastado={sumar(totales)} limite={general?.monto_anual ?? null} />
          </section>

          {conLimite.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-semibold text-gray-800 text-sm">Límites por categoría</h2>
              {conLimite.map(c => {
                const p = limitePorCategoria.get(c.id)!
                return (
                  <div key={c.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <span style={{ color: c.color }}>{c.icono || '●'}</span>
                      <h3 className="flex-1 min-w-0 truncate text-sm font-medium text-gray-800">{c.nombre}</h3>
                      <button onClick={() => abrir(c)} aria-label={`Editar límite de ${c.nombre}`}
                        className="p-2 -m-1 rounded-lg text-gray-500 hover:bg-gray-100">
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                    <Medidor label={MESES[mes]} gastado={gastos[c.id]?.[mes] ?? 0} limite={p.monto_mensual} />
                    <Medidor label={`Año ${anio}`} gastado={sumar(gastos[c.id])} limite={p.monto_anual} />
                  </div>
                )
              })}
            </section>
          )}

          {(sinLimite.length > 0 || gastoSinCategoria > 0) && (
            <section>
              <h2 className="font-semibold text-gray-800 text-sm mb-3">Categorías sin límite</h2>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                {sinLimite.map(c => (
                  <div key={c.id} className="flex items-center gap-2 px-4 py-3">
                    <span style={{ color: c.color }}>{c.icono || '●'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 truncate">{c.nombre}</p>
                      <p className="text-xs text-gray-500">{formatCOP(gastos[c.id]?.[mes] ?? 0)} en {MESES[mes].toLowerCase()}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => abrir(c)} aria-label={`Asignar límite a ${c.nombre}`}>
                      <Plus /> Asignar
                    </Button>
                  </div>
                ))}
                {gastoSinCategoria > 0 && (
                  <p className="px-4 py-3 text-xs text-gray-500">
                    Movimientos sin categoría: {formatCOP(gastoSinCategoria)} en {MESES[mes].toLowerCase()}
                  </p>
                )}
              </div>
            </section>
          )}

        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editando ? editando.nombre : 'Gasto total'} · límite {anio}</DialogTitle>
          </DialogHeader>
          <PresupuestoForm
            anio={anio}
            categoryId={editando?.id ?? null}
            actual={limitePorCategoria.get(editando?.id ?? null)}
            onClose={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
