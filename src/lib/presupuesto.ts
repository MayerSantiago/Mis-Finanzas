export const ANIO_INICIAL = 2027
export const SIN_CATEGORIA = 'sin-categoria'

/** Fracción del límite a partir de la cual se muestra advertencia */
const UMBRAL_ALERTA = 0.8

export type EstadoPresupuesto = 'ok' | 'alerta' | 'excedido'

/** Gasto de cada mes (0-11) por id de categoría */
export type GastosPorCategoria = Record<string, number[]>

export function agruparGastos(
  egresos: { monto: number; fecha: string; category_id: string | null }[],
): GastosPorCategoria {
  const gastos: GastosPorCategoria = {}
  for (const { monto, fecha, category_id } of egresos) {
    const meses = (gastos[category_id ?? SIN_CATEGORIA] ??= Array(12).fill(0))
    meses[Number(fecha.split('-')[1]) - 1] += monto
  }
  return gastos
}

export function totalPorMes(gastos: GastosPorCategoria): number[] {
  return Array.from({ length: 12 }, (_, m) =>
    Object.values(gastos).reduce((s, meses) => s + meses[m], 0))
}

export function sumar(meses: number[] | undefined): number {
  return (meses ?? []).reduce((s, v) => s + v, 0)
}

export function estadoPresupuesto(gastado: number, limite: number): EstadoPresupuesto {
  if (gastado > limite) return 'excedido'
  return gastado >= limite * UMBRAL_ALERTA ? 'alerta' : 'ok'
}

/** Año y mes (0-11) actuales en Colombia, sin depender de la zona horaria del servidor */
export function hoyColombia(): { anio: number; mes: number } {
  const [anio, mes] = new Date()
    .toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
    .split('-').map(Number)
  return { anio, mes: mes - 1 }
}
