import type { AhorroPago, PagoProgramado } from '@/types'

export const FRECUENCIAS: { meses: number | null; label: string }[] = [
  { meses: 12,   label: 'Cada año' },
  { meses: 6,    label: 'Cada 6 meses' },
  { meses: 3,    label: 'Cada 3 meses' },
  { meses: 2,    label: 'Cada 2 meses' },
  { meses: 1,    label: 'Cada mes' },
  { meses: 24,   label: 'Cada 2 años' },
  { meses: null, label: 'Una sola vez' },
]

function numeroDeMes(fechaISO: string): number {
  const [anio, mes] = fechaISO.split('-').map(Number)
  return anio * 12 + mes
}

export interface PlanPago {
  /** Meses para ahorrar: desde el actual hasta el anterior al vencimiento (mínimo 1) */
  meses: number
  separado: number
  falta: number
  /** Lo que corresponde separar este mes */
  cuota: number
  /** Lo que aún no se ha separado de la cuota de este mes */
  pendienteMes: number
  vencido: boolean
}

export function calcularPlan(pago: PagoProgramado, ahorros: AhorroPago[], hoy: string): PlanPago {
  // La cuota se calcula con lo separado antes de este mes, para que no
  // cambie a medida que se va separando durante el mes.
  let previo = pago.ahorro_inicial
  let esteMes = 0
  for (const a of ahorros) {
    if (numeroDeMes(a.fecha) < numeroDeMes(hoy)) previo += a.monto
    else esteMes += a.monto
  }
  const meses = Math.max(1, numeroDeMes(pago.fecha_vencimiento) - numeroDeMes(hoy))
  const cuota = Math.ceil(Math.max(0, pago.monto - previo) / meses)
  const separado = previo + esteMes
  return {
    meses,
    separado,
    falta: Math.max(0, pago.monto - separado),
    cuota,
    pendienteMes: Math.max(0, cuota - esteMes),
    vencido: pago.fecha_vencimiento < hoy,
  }
}

export function formatFecha(fechaISO: string): string {
  const [anio, mes, dia] = fechaISO.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
}
