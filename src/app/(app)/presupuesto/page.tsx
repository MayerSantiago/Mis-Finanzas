import { createClient } from '@/lib/supabase/server'
import { PresupuestoClient } from '@/components/presupuesto/presupuesto-client'
import { ANIO_INICIAL, agruparGastos, hoyColombia } from '@/lib/presupuesto'
import { hoyColombiaISO } from '@/lib/fecha'

// Supabase devuelve máximo 1000 filas por consulta; un año puede tener más.
const FILAS_POR_PAGINA = 1000

async function cargarEgresos(supabase: Awaited<ReturnType<typeof createClient>>, anio: number) {
  const egresos: { monto: number; fecha: string; category_id: string | null }[] = []
  for (let desde = 0; ; desde += FILAS_POR_PAGINA) {
    const { data, error } = await supabase
      .from('transactions')
      .select('monto, fecha, category_id')
      .eq('tipo', 'egreso')
      .gte('fecha', `${anio}-01-01`).lte('fecha', `${anio}-12-31`)
      .order('id')
      .range(desde, desde + FILAS_POR_PAGINA - 1)
    if (error) throw new Error(error.message)
    egresos.push(...data)
    if (data.length < FILAS_POR_PAGINA) return egresos
  }
}

export default async function PresupuestoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const hoy = hoyColombia()
  const pedido = Number((await searchParams).anio)
  const anio = Number.isInteger(pedido) && pedido >= 2000 && pedido <= 2100
    ? pedido
    : Math.max(ANIO_INICIAL, hoy.anio)

  const supabase = await createClient()
  const [presupuestos, categorias, egresos, pagos, ahorros] = await Promise.all([
    supabase.from('budgets').select('*').eq('anio', anio),
    supabase.from('categories').select('*').order('nombre'),
    cargarEgresos(supabase, anio),
    supabase.from('scheduled_payments').select('*').order('fecha_vencimiento'),
    supabase.from('scheduled_payment_savings').select('*'),
  ])

  if (presupuestos.error) {
    const faltaTabla = presupuestos.error.code === 'PGRST205'
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Presupuesto</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4">
          {faltaTabla
            ? 'Falta crear la tabla de presupuestos. Ejecuta supabase/migrations/002_budgets.sql en el SQL Editor de Supabase y recarga esta página.'
            : `No se pudo cargar el presupuesto: ${presupuestos.error.message}`}
        </div>
      </div>
    )
  }
  const errorDatos = categorias.error ?? pagos.error ?? ahorros.error
  if (errorDatos) throw new Error(errorDatos.message)

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      <PresupuestoClient
        key={anio}
        anio={anio}
        mesInicial={anio === hoy.anio ? hoy.mes : anio < hoy.anio ? 11 : 0}
        presupuestos={presupuestos.data}
        categorias={categorias.data ?? []}
        gastos={agruparGastos(egresos)}
        pagos={pagos.data ?? []}
        ahorros={ahorros.data ?? []}
        hoy={hoyColombiaISO()}
      />
    </div>
  )
}
