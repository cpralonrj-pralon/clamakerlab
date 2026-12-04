import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingCart,
  Tag,
  Users,
  ChevronRight,
  X,
  Calculator,
  BarChart3,
  Disc,
  ShieldCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  icon: React.ComponentType<{ className?: string }>
  to: string
  badge?: string
}

const mainNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/dashboard',
  },
  {
    label: 'Vendas & Pedidos',
    icon: ShoppingCart,
    to: '/pedidos',
  },
  {
    label: 'Vendas por Cliente',
    icon: BarChart3,
    to: '/vendas/clientes',
    badge: 'Dia/Mês',
  },
  {
    label: 'Produtos & Serviços',
    icon: Tag,
    to: '/produtos',
  },
  {
    label: 'Precificação 3D',
    icon: Calculator,
    to: '/precificacao',
    badge: 'Slicer',
  },
  {
    label: 'Clientes',
    icon: Users,
    to: '/clientes',
  },
]

const makerNavItems: NavItem[] = [
  {
    label: 'Estoque de Filamentos',
    icon: Disc,
    to: '/filamentos',
    badge: 'Maker 3D',
  },
]

const sistemaNavItems: NavItem[] = [
  {
    label: 'Usuários & Acessos',
    icon: ShieldCheck,
    to: '/usuarios',
    badge: 'Admin',
  },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation()

  const renderNavGroup = (items: NavItem[]) => (
    <div className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon
        const isActive =
          location.pathname === item.to ||
          (item.to !== '/dashboard' && location.pathname.startsWith(item.to))

        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => onClose()}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
              isActive
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20 font-semibold'
                : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground'
            )}
          >
            <Icon
              className={cn(
                'w-4 h-4 shrink-0 transition-colors',
                isActive ? 'text-white' : 'text-sidebar-foreground/50 group-hover:text-orange-400'
              )}
            />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-400/20 text-orange-300 border border-orange-400/30">
                {item.badge}
              </span>
            )}
            {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/80" />}
          </NavLink>
        )
      })}
    </div>
  )

  return (
    <>
      {/* Overlay mobile */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-transform duration-200',
          'lg:translate-x-0 lg:static lg:z-auto',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo Oficial CLA MAKER LAB */}
        <div className="flex items-center justify-between h-20 px-4 border-b border-sidebar-border bg-black/25">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-black flex items-center justify-center border border-orange-500/40 shadow-lg shadow-orange-500/20 shrink-0">
              <img
                src="/logo.png"
                alt="CLA MAKER LAB Logo"
                className="w-full h-full object-contain p-0.5"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-white leading-tight tracking-tight flex items-center gap-1">
                CLA <span className="text-orange-500">MAKER LAB</span>
              </p>
              <p className="text-[9px] text-slate-300 font-semibold tracking-wider uppercase mt-0.5">
                IMAGINE • CRIE • IMPRIMA
              </p>
              <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[8px] font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                GESTÃO 360°
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {/* Seção Principal */}
          <div>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Principal
            </p>
            {renderNavGroup(mainNavItems)}
          </div>

          {/* Seção Estoque 3D */}
          <div className="pt-2 border-t border-sidebar-border/50">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Estoque & Materiais 3D
            </p>
            {renderNavGroup(makerNavItems)}
          </div>

          {/* Seção Sistema */}
          <div className="pt-2 border-t border-sidebar-border/50">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Sistema & Segurança
            </p>
            {renderNavGroup(sistemaNavItems)}
          </div>
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-sidebar-border bg-black/20">
          <div className="p-2.5 rounded-lg bg-sidebar-accent/50 text-[11px] text-sidebar-foreground/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Operação CLA</span>
            </div>
            <span className="font-bold text-orange-400">Online 3D</span>
          </div>
        </div>
      </aside>
    </>
  )
}
