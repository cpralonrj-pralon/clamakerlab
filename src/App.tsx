import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthListener } from '@/hooks/useAuthListener'
import { Toaster } from '@/components/ui/toaster'
import { AuthGuard, GuestGuard } from '@/components/guards/AuthGuard'
import { AppLayout } from '@/components/layout/AppLayout'

// Páginas de auth
import LoginPage from '@/pages/auth/LoginPage'

// Páginas principais
import DashboardPage from '@/pages/dashboard/DashboardPage'
import VendasPage from '@/pages/vendas/VendasPage'
import VendasPorClientePage from '@/pages/vendas/VendasPorClientePage'
import ProdutosPage from '@/pages/produtos/ProdutosPage'
import PrecificacaoPage from '@/pages/precificacao/PrecificacaoPage'
import ClientesPage from '@/pages/clientes/ClientesPage'
import FilamentosPage from '@/pages/filamentos/FilamentosPage'
import FornecedoresPage from '@/pages/fornecedores/FornecedoresPage'
import MateriaisPage from '@/pages/materiais/MateriaisPage'
import ImpressorasPage from '@/pages/impressoras/ImpressorasPage'
import EstoquePage from '@/pages/estoque/EstoquePage'
import { PlaceholderPage } from '@/components/shared/PlaceholderPage'

function AppRoutes() {
  useAuthListener()

  return (
    <>
      <Routes>
        {/* Rota raiz */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Área pública */}
        <Route element={<GuestGuard />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Área protegida */}
        <Route element={<AuthGuard />}>
          <Route element={<AppLayout />}>
            {/* Dashboard Diário e Mensal */}
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Vendas & Pedidos */}
            <Route path="/pedidos" element={<VendasPage />} />
            <Route path="/vendas" element={<VendasPage />} />
            <Route path="/vendas/clientes" element={<VendasPorClientePage />} />
            <Route path="/clientes/acompanhamento" element={<VendasPorClientePage />} />

            {/* Catálogo de Produtos & Serviços */}
            <Route path="/produtos" element={<ProdutosPage />} />

            {/* Precificação 3D & Calculadora de Slicer */}
            <Route path="/precificacao" element={<PrecificacaoPage />} />

            {/* Clientes */}
            <Route path="/clientes" element={<ClientesPage />} />

            {/* Controle de Estoque de Filamentos 3D */}
            <Route path="/filamentos" element={<FilamentosPage />} />
            <Route path="/estoque" element={<FilamentosPage />} />
            <Route path="/materiais" element={<MateriaisPage />} />
            <Route path="/impressoras" element={<ImpressorasPage />} />
            <Route path="/fornecedores" element={<FornecedoresPage />} />

            {/* Módulos Avançados Futuros */}
            <Route
              path="/orcamentos"
              element={
                <PlaceholderPage
                  title="Orçamentos"
                  description="Crie e gerencie orçamentos para clientes"
                  fase="Avançado"
                />
              }
            />
            <Route
              path="/producao"
              element={
                <PlaceholderPage
                  title="Produção"
                  description="Ordens de produção, impressoras e fila de trabalho"
                  fase="Avançado"
                />
              }
            />
            <Route
              path="/financeiro/receber"
              element={
                <PlaceholderPage
                  title="Contas a Receber"
                  description="Gerencie recebimentos e inadimplência"
                  fase="Financeiro"
                />
              }
            />
            <Route
              path="/financeiro/pagar"
              element={
                <PlaceholderPage
                  title="Contas a Pagar"
                  description="Gerencie pagamentos e obrigações financeiras"
                  fase="Financeiro"
                />
              }
            />
            <Route
              path="/financeiro/caixa"
              element={
                <PlaceholderPage
                  title="Fluxo de Caixa"
                  description="Visualize entradas, saídas e posição de caixa"
                  fase="Financeiro"
                />
              }
            />
            <Route
              path="/configuracoes"
              element={
                <PlaceholderPage
                  title="Configurações"
                  description="Usuários, permissões e configurações do sistema"
                  fase="Configurações"
                />
              }
            />

            {/* 404 interno */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Route>
      </Routes>

      <Toaster />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
