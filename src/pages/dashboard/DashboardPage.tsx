import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUp, ShoppingCart, Calendar, Clock, DollarSign,
  ArrowUpRight, Plus, Eye, Tag, Users, CheckCircle2, RefreshCw,
  Search, X, Package, ExternalLink, Trophy
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { formatCurrency, formatNumber, formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NovaVendaModal } from '@/pages/vendas/NovaVendaModal'
import type { Pedido } from '@/types/database'

interface ProdutoRanking {
  nome: string
  qtd: number
  total: number
  produto_id?: string
  codigo?: string
}

interface DashboardData {
  // Diário
  vendasHoje: number
  faturamentoHoje: number
  lucroHoje: number
  ticketMedioHoje: number

  // Mensal
  vendasMes: number
  faturamentoMes: number
  lucroMes: number
  ticketMedioMes: number

  // Gráfico do mês
  dadosGraficoDias: { dia: string; total: number; qtd: number }[]

  // Top produtos (Top 5)
  topProdutos: ProdutoRanking[]

  // Todos os produtos do ranking
  todosProdutos: ProdutoRanking[]

  // Últimas vendas
  ultimasVendas: Pedido[]
}

export default function DashboardPage() {
  const { profile } = useAuthStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [modalNovaVendaOpen, setModalNovaVendaOpen] = useState(false)
  const [modalRankingOpen, setModalRankingOpen] = useState(false)
  const [termoBuscaRanking, setTermoBuscaRanking] = useState('')
  const [viewMode, setViewMode] = useState<'diario' | 'mensal'>('diario')

  const [data, setData] = useState<DashboardData>({
    vendasHoje: 0,
    faturamentoHoje: 0,
    lucroHoje: 0,
    ticketMedioHoje: 0,
    vendasMes: 0,
    faturamentoMes: 0,
    lucroMes: 0,
    ticketMedioMes: 0,
    dadosGraficoDias: [],
    topProdutos: [],
    todosProdutos: [],
    ultimasVendas: [],
  })

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const hoje = new Date()
      const hojeStr = hoje.toISOString().split('T')[0]
      const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().split('T')[0]

      // Busca todos os pedidos do mês atual com clientes e produtos relacionados
      const { data: pedidosMes } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(nome), itens:pedido_itens(*, produto:produtos(id, nome, codigo, categoria))')
        .gte('created_at', `${inicioMes}T00:00:00`)
        .order('created_at', { ascending: false })

      const lista = (pedidosMes as Pedido[]) || []

      // Filtra vendas de hoje
      const vendasHojeList = lista.filter((p) => {
        const pDate = p.created_at ? p.created_at.split('T')[0] : ''
        return pDate === hojeStr
      })

      const fatHoje = vendasHojeList.reduce((acc, p) => acc + Number(p.total || 0), 0)
      const lucroHoje = vendasHojeList.reduce((acc, p) => acc + Number(p.lucro_bruto || 0), 0)

      const fatMes = lista.reduce((acc, p) => acc + Number(p.total || 0), 0)
      const lucroMes = lista.reduce((acc, p) => acc + Number(p.lucro_bruto || 0), 0)

      // Monta gráfico diário do mês
      const diasMap: Record<number, { total: number; qtd: number }> = {}
      const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate()
      for (let d = 1; d <= diasNoMes; d++) {
        diasMap[d] = { total: 0, qtd: 0 }
      }

      lista.forEach((p) => {
        if (p.created_at) {
          const diaNum = new Date(p.created_at).getDate()
          if (diasMap[diaNum]) {
            diasMap[diaNum].total += Number(p.total || 0)
            diasMap[diaNum].qtd += 1
          }
        }
      })

      const dadosGrafico = Object.entries(diasMap)
        .filter(([dia]) => Number(dia) <= hoje.getDate())
        .map(([dia, val]) => ({
          dia: `Dia ${dia}`,
          total: val.total,
          qtd: val.qtd,
        }))

      // Agrupa produtos mais vendidos usando catálogo relacionado
      const produtosMap: Record<string, { qtd: number; total: number; produto_id?: string; codigo?: string }> = {}
      lista.forEach((p) => {
        p.itens?.forEach((it) => {
          const nome = it.produto?.nome || it.descricao || 'Item avulso'
          if (!produtosMap[nome]) {
            produtosMap[nome] = {
              qtd: 0,
              total: 0,
              produto_id: it.produto_id || it.produto?.id,
              codigo: it.produto?.codigo,
            }
          }
          produtosMap[nome].qtd += Number(it.quantidade || 0)
          produtosMap[nome].total += Number(it.total_item || 0)
        })
      })

      const todosProdutos = Object.entries(produtosMap)
        .map(([nome, val]) => ({
          nome,
          qtd: val.qtd,
          total: val.total,
          produto_id: val.produto_id,
          codigo: val.codigo,
        }))
        .sort((a, b) => b.total - a.total)

      const topProdutos = todosProdutos.slice(0, 5)

      setData({
        vendasHoje: vendasHojeList.length,
        faturamentoHoje: fatHoje,
        lucroHoje: lucroHoje,
        ticketMedioHoje: vendasHojeList.length > 0 ? fatHoje / vendasHojeList.length : 0,

        vendasMes: lista.length,
        faturamentoMes: fatMes,
        lucroMes: lucroMes,
        ticketMedioMes: lista.length > 0 ? fatMes / lista.length : 0,

        dadosGraficoDias: dadosGrafico,
        topProdutos: topProdutos,
        todosProdutos: todosProdutos,
        ultimasVendas: lista.slice(0, 6),
      })
    } catch (err) {
      console.error('[Dashboard] Erro ao carregar dados:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const produtosFiltrados = useMemo(() => {
    if (!termoBuscaRanking.trim()) return data.todosProdutos
    const termo = termoBuscaRanking.toLowerCase()
    return data.todosProdutos.filter((p) =>
      p.nome.toLowerCase().includes(termo) || (p.codigo && p.codigo.toLowerCase().includes(termo))
    )
  }, [data.todosProdutos, termoBuscaRanking])

  const totalFatGeral = useMemo(() => {
    return data.todosProdutos.reduce((acc, p) => acc + p.total, 0)
  }, [data.todosProdutos])

  const totalQtdGeral = useMemo(() => {
    return data.todosProdutos.reduce((acc, p) => acc + p.qtd, 0)
  }, [data.todosProdutos])

  const maiorFaturamento = useMemo(() => {
    return data.todosProdutos.length > 0 ? data.todosProdutos[0].total : 1
  }, [data.todosProdutos])

  const nomeUsuario = profile?.nome?.split(' ')[0] || 'Gestor'

  return (
    <div className="space-y-6">
      {/* Header com Saudação e Botão Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Olá, {nomeUsuario}! 👋
          </h1>
          <p className="text-muted-foreground text-sm">
            Acompanhe o faturamento diário, mensal e desempenho da CLA MAKER LAB
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Seletor Diário / Mensal */}
          <div className="bg-muted p-1 rounded-lg flex items-center text-xs font-medium">
            <button
              onClick={() => setViewMode('diario')}
              className={cn(
                'px-3 py-1.5 rounded-md transition-colors',
                viewMode === 'diario' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              ☀️ Hoje (Diário)
            </button>
            <button
              onClick={() => setViewMode('mensal')}
              className={cn(
                'px-3 py-1.5 rounded-md transition-colors',
                viewMode === 'mensal' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              📅 Este Mês (Mensal)
            </button>
          </div>

          <Button variant="outline" size="icon" onClick={fetchDashboard} title="Atualizar">
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </Button>

          <Button
            onClick={() => setModalNovaVendaOpen(true)}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20"
          >
            <Plus className="w-4 h-4 mr-1" />
            Nova Venda
          </Button>
        </div>
      </div>

      {/* CARDS PRINCIPAIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-orange-200 dark:border-orange-900/60 bg-gradient-to-br from-orange-50/60 to-background dark:from-orange-950/20">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {viewMode === 'diario' ? 'Faturamento de Hoje' : 'Faturamento do Mês'}
            </CardTitle>
            <div className="w-9 h-9 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-foreground">
              {formatCurrency(viewMode === 'diario' ? data.faturamentoHoje : data.faturamentoMes)}
            </div>
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-semibold">
              {viewMode === 'diario' ? 'Receita gerada no dia atual' : 'Acumulado no mês corrente'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {viewMode === 'diario' ? 'Vendas Hoje' : 'Total de Vendas no Mês'}
            </CardTitle>
            <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-foreground">
              {viewMode === 'diario' ? data.vendasHoje : data.vendasMes}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Pedidos concluídos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ticket Médio</CardTitle>
            <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-foreground">
              {formatCurrency(viewMode === 'diario' ? data.ticketMedioHoje : data.ticketMedioMes)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Valor médio por venda</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {viewMode === 'diario' ? 'Lucro Bruto Hoje' : 'Lucro Bruto no Mês'}
            </CardTitle>
            <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(viewMode === 'diario' ? data.lucroHoje : data.lucroMes)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Receita menos custos de fabricação</p>
          </CardContent>
        </Card>
      </div>

      {/* GRÁFICO DE EVOLUÇÃO E PRODUTOS MAIS VENDIDOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico do Mês */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base font-semibold">Evolução de Vendas no Mês</CardTitle>
              <p className="text-xs text-muted-foreground">Faturamento dia a dia no mês atual</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
              Total Mês: {formatCurrency(data.faturamentoMes)}
            </span>
          </CardHeader>
          <CardContent className="pt-4">
            {data.dadosGraficoDias.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.dadosGraficoDias} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="corVendas" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                    <XAxis dataKey="dia" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v}`} />
                    <Tooltip
                      formatter={(val: any) => [formatCurrency(val), 'Faturamento']}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="total" stroke="#f97316" strokeWidth={2.5} fillOpacity={1} fill="url(#corVendas)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                Nenhuma venda registrada neste mês ainda.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Produtos Mais Vendidos */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-500" />
                Produtos Mais Vendidos
              </CardTitle>
              {data.todosProdutos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setModalRankingOpen(true)}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 hover:underline flex items-center gap-1 group transition-colors"
                >
                  Ver todos ({data.todosProdutos.length})
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Itens com maior faturamento no mês</p>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between">
            {data.topProdutos.length > 0 ? (
              <div className="space-y-3.5">
                {data.topProdutos.map((prod, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs group">
                    <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
                      <span
                        className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0',
                          idx === 0
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                            : idx === 1
                            ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300'
                            : idx === 2
                            ? 'bg-orange-50 text-orange-900 dark:bg-orange-950/50 dark:text-orange-400 border border-orange-200'
                            : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0 truncate">
                        <p className="font-medium text-foreground truncate group-hover:text-orange-600 transition-colors">
                          {prod.nome}
                        </p>
                        <span className="text-[11px] text-muted-foreground">{prod.qtd} vendido(s)</span>
                      </div>
                    </div>
                    <span className="font-bold text-foreground shrink-0">{formatCurrency(prod.total)}</span>
                  </div>
                ))}

                {data.todosProdutos.length > 5 && (
                  <div className="pt-3 border-t border-border mt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setModalRankingOpen(true)}
                      className="w-full text-xs font-semibold text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900 hover:bg-orange-50 dark:hover:bg-orange-950/40 flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Ver todos os {data.todosProdutos.length} produtos vendidos
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-muted-foreground text-xs">
                Ainda não há vendas registradas para ranquear produtos.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ÚLTIMAS VENDAS REALIZADAS */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-base font-semibold">Últimas Vendas Realizadas</CardTitle>
            <p className="text-xs text-muted-foreground">Acompanhamento das transações recentes</p>
          </div>
          <a
            href="/vendas"
            className="text-xs font-semibold text-orange-600 hover:text-orange-700 underline underline-offset-4"
          >
            Ver todas as vendas →
          </a>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="text-left py-2 font-medium">Pedido</th>
                  <th className="text-left py-2 font-medium">Cliente</th>
                  <th className="text-left py-2 font-medium hidden md:table-cell">Pagamento</th>
                  <th className="text-right py-2 font-medium">Valor Total</th>
                  <th className="text-right py-2 font-medium hidden sm:table-cell">Lucro</th>
                  <th className="text-center py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y border-border">
                {data.ultimasVendas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">
                      Nenhuma venda registrada ainda. Clique em <strong>Nova Venda</strong> para começar!
                    </td>
                  </tr>
                ) : (
                  data.ultimasVendas.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {p.numero}
                        <span className="text-[11px] text-muted-foreground block font-sans font-normal">
                          {formatDate(p.created_at)}
                        </span>
                      </td>
                      <td className="py-2.5 font-medium">{p.cliente?.nome || 'Consumidor Final'}</td>
                      <td className="py-2.5 text-xs text-muted-foreground hidden md:table-cell">
                        {p.forma_pagamento || 'PIX'}
                      </td>
                      <td className="py-2.5 text-right font-bold text-foreground">
                        {formatCurrency(p.total)}
                      </td>
                      <td className="py-2.5 text-right text-xs font-semibold text-emerald-600 hidden sm:table-cell">
                        +{formatCurrency(p.lucro_bruto || 0)}
                      </td>
                      <td className="py-2.5 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {p.status_pagamento || 'Pago'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* MODAL RANKING COMPLETO DE PRODUTOS */}
      {modalRankingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setModalRankingOpen(false)}
          />
          <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-border overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header Modal */}
            <div className="p-4 sm:p-5 border-b border-border flex items-center justify-between bg-muted/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-sm">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    Ranking Completo de Produtos Vendidos
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300">
                      {data.todosProdutos.length} produtos
                    </span>
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Desempenho detalhado de cada produto vendido no mês atual
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalRankingOpen(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Barra de Filtro e Atalhos */}
            <div className="p-4 border-b border-border bg-background flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Pesquisar por nome do produto..."
                  value={termoBuscaRanking}
                  onChange={(e) => setTermoBuscaRanking(e.target.value)}
                  className="pl-9 pr-8 text-xs h-9"
                />
                {termoBuscaRanking && (
                  <button
                    type="button"
                    onClick={() => setTermoBuscaRanking('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setModalRankingOpen(false)
                    navigate('/produtos')
                  }}
                  className="text-xs flex items-center gap-1.5 h-9"
                >
                  <Package className="w-3.5 h-3.5" />
                  Ir para Catálogo Completo
                  <ExternalLink className="w-3 h-3 text-muted-foreground" />
                </Button>
              </div>
            </div>

            {/* Lista dos Produtos no Ranking */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {produtosFiltrados.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-sm">
                  Nenhum produto encontrado para &quot;{termoBuscaRanking}&quot;.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {produtosFiltrados.map((prod, idx) => {
                    const pctDoMaior = maiorFaturamento > 0 ? (prod.total / maiorFaturamento) * 100 : 0
                    const pctGeral = totalFatGeral > 0 ? (prod.total / totalFatGeral) * 100 : 0
                    const precoMedioUnit = prod.qtd > 0 ? prod.total / prod.qtd : 0

                    return (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {/* Posição + Nome */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <span
                            className={cn(
                              'w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0',
                              idx === 0
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                                : idx === 1
                                ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300'
                                : idx === 2
                                ? 'bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-400 border border-orange-300'
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            #{idx + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm text-foreground truncate">
                              {prod.nome}
                            </h4>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                              <span>
                                Quantidade: <strong className="text-foreground">{prod.qtd} un.</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Preço médio:{' '}
                                <strong className="text-foreground">{formatCurrency(precoMedioUnit)}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Fat.: <strong className="text-orange-600 dark:text-orange-400">{pctGeral.toFixed(1)}%</strong> do mês
                              </span>
                            </div>
                            {/* Barra de progresso visual */}
                            <div className="w-full bg-muted rounded-full h-1.5 mt-2 overflow-hidden">
                              <div
                                className="bg-orange-500 h-1.5 rounded-full transition-all"
                                style={{ width: `${Math.max(pctDoMaior, 3)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Valor total */}
                        <div className="sm:text-right shrink-0 pl-10 sm:pl-0">
                          <span className="text-base font-extrabold text-foreground block">
                            {formatCurrency(prod.total)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {prod.qtd} unidade(s)
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Rodapé Resumo */}
            <div className="p-3.5 sm:p-4 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
              <div>
                Exibindo <strong>{produtosFiltrados.length}</strong> de <strong>{data.todosProdutos.length}</strong> produtos vendidos
              </div>
              <div className="flex items-center gap-4">
                <span>
                  Total de peças: <strong className="text-foreground">{totalQtdGeral} un.</strong>
                </span>
                <span>
                  Faturamento geral: <strong className="text-orange-600 dark:text-orange-400 text-sm font-bold">{formatCurrency(totalFatGeral)}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nova Venda */}
      <NovaVendaModal
        open={modalNovaVendaOpen}
        onClose={() => setModalNovaVendaOpen(false)}
        onSuccess={fetchDashboard}
      />
    </div>
  )
}
