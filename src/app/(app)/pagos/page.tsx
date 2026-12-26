import { createClient } from '@/lib/supabase/server'
import { PagosClient } from '@/components/pagos/pagos-client'
import { hoyColombiaISO } from '@/lib/fecha'

export default async function PagosPage() {
  const supabase = await createClient()
  const [pagos, ahorros, categorias, cuentas] = await Promise.all([
    supabase.from('scheduled_payments').select('*').order('fecha_vencimiento'),
    supabase.from('scheduled_payment_savings').select('*').order('fecha', { ascending: false }),
    supabase.from('categories').select('*').eq('tipo', 'egreso').order('nombre'),
    supabase.from('accounts').select('*').order('nombre'),
  ])

  const errorPagos = pagos.error ?? ahorros.error
  if (errorPagos) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Pagos programados</h1>
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4">
          {errorPagos.code === 'PGRST205'
            ? 'Falta crear las tablas de pagos programados. Ejecuta supabase/migrations/003_scheduled_payments.sql en el SQL Editor de Supabase y recarga esta página.'
            : `No se pudieron cargar los pagos: ${errorPagos.message}`}
        </div>
      </div>
    )
  }
  const errorDatos = categorias.error ?? cuentas.error
  if (errorDatos) throw new Error(errorDatos.message)

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto">
      <PagosClient
        pagos={pagos.data ?? []}
        ahorros={ahorros.data ?? []}
        categorias={categorias.data ?? []}
        cuentas={cuentas.data ?? []}
        hoy={hoyColombiaISO()}
      />
    </div>
  )
}
