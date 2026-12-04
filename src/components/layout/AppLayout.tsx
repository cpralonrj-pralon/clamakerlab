import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard de Vendas',
  '/pedidos': 'Vendas & Pedidos',
  '/vendas': 'Vendas & Pedidos',
  '/produtos': 'Produtos & Serviços',
  '/clientes': 'Clientes',
  '/fornecedores': 'Fornecedores',
  '/materiais': 'Materiais & Insumos',
  '/impressoras': 'Impressoras',
  '/estoque': 'Estoque & Saldos',
  '/orcamentos': 'Orçamentos',
  '/producao': 'Produção',
  '/financeiro/receber': 'Contas a Receber',
  '/financeiro/pagar': 'Contas a Pagar',
  '/financeiro/caixa': 'Fluxo de Caixa',
  '/configuracoes': 'Configurações',
}

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  const title = pageTitles[location.pathname] ?? 'CLA MAKER LAB'

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} title={title} />

        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 max-w-screen-2xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
