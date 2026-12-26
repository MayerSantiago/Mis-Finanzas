'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Home, List, CreditCard, BarChart2, Plus, Menu, Wallet, Tag, PiggyBank, CalendarClock, LogOut } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useLogout } from './use-logout'

const navItems = [
  { href: '/dashboard',    label: 'Inicio',       icon: Home },
  { href: '/movimientos',  label: 'Movimientos',  icon: List },
  { href: '/estadisticas', label: 'Estadísticas', icon: BarChart2 },
]

const masItems = [
  { href: '/presupuesto', label: 'Presupuesto', icon: PiggyBank },
  { href: '/pagos',       label: 'Pagos programados', icon: CalendarClock },
  { href: '/cuentas',     label: 'Cuentas',     icon: Wallet },
  { href: '/categorias',  label: 'Categorías',  icon: Tag },
  { href: '/deudas',      label: 'Deudas',      icon: CreditCard },
]

const itemClass = 'flex flex-col items-center gap-0.5 flex-1 py-2'

function ItemContent({ icon: Icon, label, active }: { icon: typeof Home; label: string; active: boolean }) {
  return (
    <>
      <Icon className={`h-5 w-5 ${active ? 'text-emerald-600' : 'text-gray-400'}`} />
      <span className={`text-[10px] ${active ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
        {label}
      </span>
    </>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const logout = useLogout()
  const [masOpen, setMasOpen] = useState(false)

  function handleFAB() {
    router.push('/movimientos?nuevo=1')
  }

  const enMas = masItems.some(({ href }) => pathname.startsWith(href))

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 md:hidden">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {navItems.slice(0, 2).map(({ href, label, icon }) => (
          <Link key={href} href={href} className={itemClass}>
            <ItemContent icon={icon} label={label} active={pathname === href} />
          </Link>
        ))}

        {/* FAB central */}
        <button
          onClick={handleFAB}
          className="flex flex-col items-center flex-1 -mt-6"
          aria-label="Agregar movimiento"
        >
          <span className="bg-emerald-600 rounded-full p-3.5 shadow-lg shadow-emerald-200">
            <Plus className="h-6 w-6 text-white" />
          </span>
        </button>

        {navItems.slice(2).map(({ href, label, icon }) => (
          <Link key={href} href={href} className={itemClass}>
            <ItemContent icon={icon} label={label} active={pathname === href} />
          </Link>
        ))}

        <button onClick={() => setMasOpen(true)} aria-haspopup="dialog" className={itemClass}>
          <ItemContent icon={Menu} label="Más" active={enMas} />
        </button>
      </div>

      <Dialog open={masOpen} onOpenChange={setMasOpen}>
        <DialogContent className="top-auto bottom-0 left-0 translate-x-0 translate-y-0 max-w-none sm:max-w-none rounded-b-none pb-[calc(1rem+env(safe-area-inset-bottom))] md:hidden">
          <DialogHeader>
            <DialogTitle>Más opciones</DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            {masItems.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMasOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                  pathname.startsWith(href) ? 'bg-emerald-50 text-emerald-700' : 'text-gray-700 active:bg-gray-100'
                }`}
              >
                <Icon className="h-5 w-5" /> {label}
              </Link>
            ))}
            <button
              onClick={logout}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-red-600 w-full active:bg-red-50"
            >
              <LogOut className="h-5 w-5" /> Cerrar sesión
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  )
}
