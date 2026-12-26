import Link from 'next/link'
import { formatCOP } from '@/lib/format'
import { calcularPlan, proyectarCuota } from '@/lib/pagos'
import { sumar, totalPorMes, type GastosPorCategoria } from '@/lib/presupuesto'
import type { AhorroPago, Categoria, PagoProgramado, Presupuesto } from '@/types'

const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

/** b = null cuando no hay dato para esa fila */
interface Fila { id: string; nombre: string; a: number; b: number | null }

function Tabla({ titulo, nota, columnas, operacion, filas, resaltada }: {
  titulo: string
  nota: string
  columnas: [string, string, string, string]
  /** La última columna es a - b o a + b */
  operacion: 'resta' | 'suma'
  filas: Fila[]
  resaltada?: string
}) {
  const total = {
    a: filas.reduce((s, f) => s + f.a, 0),
    b: filas.reduce((s, f) => s + (f.b ?? 0), 0),
  }
  const celda = 'py-2 pl-2 text-right tabular-nums whitespace-nowrap'

  function resultado(a: number, b: number) {
    if (operacion === 'suma') return <td className={`${celda} font-semibold text-gray-900`}>{numero.format(a + b)}</td>
    return <td className={`${celda} ${b > a ? 'text-red-600 font-semibold' : 'text-emerald-700'}`}>{numero.format(a - b)}</td>
  }

  return (
    <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <h2 className="font-semibold text-gray-800 text-sm">{titulo}</h2>
      <p className="text-xs text-gray-500 mb-2">{nota}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-gray-700">
          <thead>
            <tr className="text-gray-500 border-b border-gray-200">
              {columnas.map((c, i) => (
                <th key={c} scope="col" className={`py-2 font-medium ${i === 0 ? 'text-left' : 'pl-2 text-right'}`}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filas.map(f => (
              <tr key={f.id} className={f.id === resaltada ? 'bg-emerald-50' : ''}>
                <th scope="row" className="py-2 text-left font-normal break-words">{f.nombre}</th>
                <td className={celda}>{numero.format(f.a)}</td>
                <td className={celda}>{f.b === null ? '—' : numero.format(f.b)}</td>
                {resultado(f.a, f.b ?? 0)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 font-bold text-gray-900">
              <th scope="row" className="py-2 text-left">Total</th>
              <td className={celda}>{numero.format(total.a)}</td>
              <td className={celda}>{numero.format(total.b)}</td>
              {resultado(total.a, total.b)}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}

interface Props {
  anio: number
  mes: number
  meses: string[]
  categorias: Categoria[]
  limites: Map<string | null, Presupuesto>
  gastos: GastosPorCategoria
  pagos: PagoProgramado[]
  ahorros: AhorroPago[]
  hoy: string
}

export function InformePresupuesto({ anio, mes, meses, categorias, limites, gastos, pagos, ahorros, hoy }: Props) {
  const conMensual = categorias.flatMap(c => {
    const presupuesto = limites.get(c.id)?.monto_mensual
    return presupuesto ? [{ id: c.id, nombre: `${c.icono ?? ''} ${c.nombre}`.trim(), a: presupuesto }] : []
  })

  if (conMensual.length === 0 && pagos.length === 0) {
    return (
      <p className="text-center text-sm text-gray-500 py-12">
        Asigna un máximo mensual a tus categorías en la pestaña Límites para generar el informe.
      </p>
    )
  }

  const nombreMes = meses[mes].toLowerCase()
  const [anioHoy, mesHoy] = hoy.split('-').map(Number)
  const esMesActual = anio === anioHoy && mes === mesHoy - 1
  const mesPasado = anio < anioHoy || (anio === anioHoy && mes < mesHoy - 1)

  const presupuestoMes = conMensual.reduce((s, c) => s + c.a, 0)
  const porCategoria = conMensual
    .map(c => ({ ...c, b: gastos[c.id]?.[mes] ?? 0 }))
    .sort((x, y) => y.a - x.a)
  const gastadoPorMes = meses.map((_, m) => sumar(conMensual.map(c => gastos[c.id]?.[m] ?? 0)))
  const sinPresupuesto = totalPorMes(gastos)[mes] - gastadoPorMes[mes]

  const planes = pagos.map(pago => ({
    pago,
    plan: calcularPlan(pago, ahorros.filter(a => a.payment_id === pago.id), hoy),
  }))
  const separarPorMes = meses.map((_, m) => {
    const cuotas = planes.map(({ pago, plan }) => proyectarCuota(pago, plan, hoy, anio, m))
    return cuotas.includes(null) ? null : sumar(cuotas as number[])
  })
  const separarMes = separarPorMes[mes]
  const porPago = planes
    .map(({ pago, plan }) => ({
      id: pago.id,
      nombre: pago.nombre,
      a: proyectarCuota(pago, plan, hoy, anio, mes) ?? 0,
      b: esMesActual ? plan.separadoMes : 0,
    }))
    .filter(f => f.a > 0 || f.b > 0)

  return (
    <div className="space-y-5">
      <section className="bg-emerald-50 text-emerald-800 rounded-2xl p-4">
        <h2 className="text-xs">Total que necesitas en {nombreMes} {anio}</h2>
        <p className="text-2xl font-bold">{formatCOP(presupuestoMes + (separarMes ?? 0))}</p>
        <dl className="text-xs mt-2 space-y-1">
          <div className="flex justify-between gap-2">
            <dt>Presupuesto de categorías</dt><dd>{formatCOP(presupuestoMes)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Separar para pagos programados</dt><dd>{separarMes === null ? '—' : formatCOP(separarMes)}</dd>
          </div>
        </dl>
        {mesPasado && pagos.length > 0 && (
          <p className="text-xs mt-2">Los pagos programados se suman desde el mes actual en adelante.</p>
        )}
        {pagos.length === 0 && (
          <Link href="/pagos" className="inline-block text-xs mt-2 font-medium underline underline-offset-2">
            Registrar pagos programados
          </Link>
        )}
      </section>

      {conMensual.length > 0 && (
        <Tabla titulo={`Presupuesto de ${nombreMes}`} columnas={['Categoría', 'Presup.', 'Gastado', 'Queda']}
          operacion="resta" filas={porCategoria} nota="Categorías con máximo mensual. Valores en pesos." />
      )}
      {conMensual.length > 0 && sinPresupuesto > 0 && (
        <p className="text-xs text-amber-700 px-1">
          Además gastaste $ {numero.format(sinPresupuesto)} en {nombreMes} por fuera de estas categorías.
        </p>
      )}

      {porPago.length > 0 && (
        <Tabla titulo={`Pagos programados en ${nombreMes}`} columnas={['Pago', 'Separar', 'Separado', 'Falta']}
          operacion="resta" filas={porPago.map(f => ({ ...f, b: Math.min(f.a, f.b) }))}
          nota="Cuota del mes para cada pago. Valores en pesos." />
      )}

      {pagos.length > 0 && (
        <Tabla titulo={`Cuánto necesitas cada mes de ${anio}`} columnas={['Mes', 'Presup.', 'Pagos', 'Total']}
          operacion="suma" resaltada={meses[mes]}
          filas={meses.map((nombre, m) => ({ id: nombre, nombre, a: presupuestoMes, b: separarPorMes[m] }))}
          nota="Supone que separas la cuota y pagas a tiempo. Valores en pesos." />
      )}

      {conMensual.length > 0 && (
        <Tabla titulo={`Gasto mes a mes ${anio}`} columnas={['Mes', 'Presup.', 'Gastado', 'Queda']}
          operacion="resta" resaltada={meses[mes]}
          filas={meses.map((nombre, m) => ({ id: nombre, nombre, a: presupuestoMes, b: gastadoPorMes[m] }))}
          nota="Solo categorías con máximo mensual. Valores en pesos." />
      )}
    </div>
  )
}
