export type TipoCuenta = 'efectivo' | 'debito' | 'credito' | 'ahorros' | 'otro'
export type GrupoCategoria = 'necesidad' | 'gusto' | 'otro'
export type TipoMovimiento = 'ingreso' | 'egreso'
export type TipoTasa = 'EA' | 'EM' | 'NM'
export type EstadoDeuda = 'activa' | 'pagada'
export type TipoAbono = 'capital' | 'interes' | 'mixto'
export type PersonaGrupo = 'personal' | 'familia' | 'amigos' | 'novia'

export const PERSONA_GRUPOS: { key: PersonaGrupo; label: string; emoji: string; color: string }[] = [
  { key: 'personal', label: 'Personal',  emoji: '👤', color: '#10b981' },
  { key: 'familia',  label: 'Familia',   emoji: '👨‍👩‍👧', color: '#3b82f6' },
  { key: 'amigos',   label: 'Amigos',    emoji: '👥', color: '#f59e0b' },
  { key: 'novia',    label: 'Novia',     emoji: '💕', color: '#ec4899' },
]

export interface Cuenta {
  id: string
  user_id: string
  nombre: string
  tipo: TipoCuenta
  banco: string | null
  ultimos_digitos: string | null
  cupo: number | null
  saldo_actual: number | null
  created_at: string
  updated_at: string
}

export interface Categoria {
  id: string
  user_id: string
  nombre: string
  tipo: TipoMovimiento
  color: string
  icono: string | null
  grupo: GrupoCategoria
  macro_category_id: string | null
  macro_categories?: MacroCategoria
  es_predeterminada: boolean
  created_at: string
  updated_at: string
}

export interface MacroCategoria {
  id: string
  user_id: string
  nombre: string
  color: string
  icono: string | null
  created_at: string
  updated_at: string
}

export interface Transaccion {
  id: string
  user_id: string
  tipo: TipoMovimiento
  monto: number
  fecha: string
  category_id: string | null
  account_id: string | null
  establecimiento: string | null
  persona_grupo: PersonaGrupo | null
  rubro: string | null
  detalle: string | null
  created_at: string
  updated_at: string
  categories?: Categoria
  accounts?: Cuenta
}

export interface Deuda {
  id: string
  user_id: string
  nombre: string
  monto_original: number
  saldo_actual: number
  tasa_interes: number
  tasa_tipo: TipoTasa
  fecha_inicio: string
  cuota_estimada: number | null
  plazo_meses: number | null
  estado: EstadoDeuda
  created_at: string
  updated_at: string
}

export interface AbonoDeuda {
  id: string
  user_id: string
  debt_id: string
  monto: number
  fecha: string
  tipo: TipoAbono
  nota: string | null
  created_at: string
  updated_at: string
}

export interface Presupuesto {
  id: string
  user_id: string
  anio: number
  /** null = límite general, aplica a todos los egresos */
  category_id: string | null
  monto_mensual: number | null
  monto_anual: number | null
  created_at: string
  updated_at: string
}

export interface PagoProgramado {
  id: string
  user_id: string
  nombre: string
  monto: number
  fecha_vencimiento: string
  dia_vencimiento: number
  /** Cada cuántos meses se repite; null = una sola vez */
  frecuencia_meses: number | null
  category_id: string | null
  ahorro_inicial: number
  created_at: string
  updated_at: string
}

export interface AhorroPago {
  id: string
  user_id: string
  payment_id: string
  monto: number
  fecha: string
  created_at: string
}
