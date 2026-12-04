import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Search, ShoppingCart, Calendar, RefreshCw, ChevronLeft, ChevronRight,
  TrendingUp, CreditCard, Clock, CheckCircle2, AlertCircle, Eye, Pencil, XCircle, Trash2, Users
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NovaVendaModal } from './NovaVendaModal'
import { EditarPedidoModal } from './EditarPedidoModal'
import type { Pedido } from '@/types/database'

const PAGE_SIZE = 10

const formaPagamentoLabels: Record<string, string> = {
  PIX: 'PIX',
  CARTAO_CREDITO: 'Cartão de Crédito',
  CARTAO_DEBITO: 'Cartão de Débito',
  DINHEIRO: 'Dinheiro',
  BOLETO: 'Boleto',
  A_PRAZO: 'A Prazo',
}

export default function VendasPage() {
  const { toast } = useToast()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>('todos')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [loading, setLoading] = useState(true)
  const [modalNovaVendaOpen, setModalNovaVendaOpen] = useState(false)
  const [pedidoDetalhe, setPedidoDetalhe] = useState<Pedido | null>(null)
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null)
  const [pedidoEditandoId, setPedidoEditandoId] = useState<string | null>(null)
  const [modalEditarOpen, setModalEditarOpen] = useState(false)

  // Métricas rápidas do topo
  const [kpis, setKpis] = useState({
    totalVendas: 0,
    faturamentoTotal: 0,
    faturamentoPago: 0,
    qtdPagas: 0,
    faturamentoPendente: 0,
    qtdPendentes: 0,
    lucroTotal: 0,
    ticketMedio: 0,
  })

  const fetchPedidos = useCallback(async () => {
    setLoading(true)

    // Query paginada para a tabela
    let query = supabase
      .from('pedidos')
      .select('*, cliente:clientes(id, nome, cpf_cnpj), itens:pedido_itens(*, produto:produtos(id, nome, codigo, categoria))', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Query agregada para os KPIs (sem limitar a 10 linhas)
    let kpiQuery = supabase
      .from('pedidos')
      .select('total, lucro_bruto, status_pagamento')

    // Filtros de período
    const hoje = new Date()
    if (filtroPeriodo === 'hoje') {
      const dataStr = hoje.toISOString().split('T')[0]
      query = query.gte('created_at', `${dataStr}T00:00:00`)
      kpiQuery = kpiQuery.gte('created_at', `${dataStr}T00:00:00`)
    } else if (filtroPeriodo === 'mes') {
      const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1).toISOString().split('T')[0]
      query = query.gte('created_at', `${primeiroDia}T00:00:00`)
      kpiQuery = kpiQuery.gte('created_at', `${primeiroDia}T00:00:00`)
    }

    if (search.trim()) {
      const filterStr = `numero.ilike.%${search.trim()}%,observacoes.ilike.%${search.trim()}%`
      query = query.or(filterStr)
      kpiQuery = kpiQuery.or(filterStr)
    }

    // Filtro por status de pagamento na tabela
    if (filtroStatus !== 'todos') {
      query = query.eq('status_pagamento', filtroStatus)
    }

    const [resPaginada, resKpi] = await Promise.all([
      query.range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1),
      kpiQuery,
    ])

    if (resPaginada.error) {
      toast({ variant: 'destructive', title: 'Erro ao carregar vendas', description: resPaginada.error.message })
    } else {
      const lista = (resPaginada.data as Pedido[]) ?? []
      setPedidos(lista)
      setTotal(resPaginada.count ?? 0)

      // Calcula KPIs sobre a totalidade dos registros do período filtrado
      const kpiList = (resKpi.data as { total: number; lucro_bruto: number; status_pagamento: string }[]) || []
      const totalRegistros = kpiList.length

      const pagosList = kpiList.filter((p) => p.status_pagamento === 'PAGO')
      const pendentesList = kpiList.filter((p) => p.status_pagamento === 'PENDENTE')

      const faturamentoTotal = kpiList.reduce((acc, p) => acc + Number(p.total || 0), 0)
      const faturamentoPago = pagosList.reduce((acc, p) => acc + Number(p.total || 0), 0)
      const faturamentoPendente = pendentesList.reduce((acc, p) => acc + Number(p.total || 0), 0)
      const lucro = kpiList.reduce((acc, p) => acc + Number(p.lucro_bruto || 0), 0)

      setKpis({
        totalVendas: totalRegistros,
        faturamentoTotal,
        faturamentoPago,
        qtdPagas: pagosList.length,
        faturamentoPendente,
        qtdPendentes: pendentesList.length,
        lucroTotal: lucro,
        ticketMedio: totalRegistros > 0 ? faturamentoTotal / totalRegistros : 0,
      })
    }
    setLoading(false)
  }, [page, search, filtroPeriodo, filtroStatus, toast])

  const handleConfirmarPagamento = async (pedidoId: string, pedidoNumero: string) => {
    setConfirmandoId(pedidoId)
    try {
      const { error } = await supabase
        .from('pedidos')
        .update({ status_pagamento: 'PAGO' })
        .eq('id', pedidoId)

      if (error) throw error

      toast({
        title: 'Pagamento confirmado! 💰',
        description: `O pedido ${pedidoNumero} foi marcado como Pago.`,
      })

      if (pedidoDetalhe && pedidoDetalhe.id === pedidoId) {
        setPedidoDetalhe({ ...pedidoDetalhe, status_pagamento: 'PAGO' })
      }

      await fetchPedidos()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao confirmar pagamento',
        description: err.message,
      })
    } finally {
      setConfirmandoId(null)
    }
  }

  const handleEditarPedido = (id: string) => {
    setPedidoEditandoId(id)
    setModalEditarOpen(true)
  }

  const handleCancelarPedidoDireto = async (pedidoId: string, pedidoNumero: string) => {
    const confirma = window.confirm(`Deseja realmente cancelar o pedido ${pedidoNumero}? O status do pedido e pagamento se tornarão CANCELADO.`)
    if (!confirma) return

    try {
      const { error } = await supabase
        .from('pedidos')
        .update({
          status: 'CANCELADO',
          status_pagamento: 'CANCELADO',
          updated_at: new Date().toISOString(),
        })
        .eq('id', pedidoId)

      if (error) throw error

      toast({
        title: 'Pedido cancelado! ❌',
        description: `O pedido ${pedidoNumero} foi alterado para Cancelado.`,
      })

      if (pedidoDetalhe && pedidoDetalhe.id === pedidoId) {
        setPedidoDetalhe(null)
      }

      await fetchPedidos()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao cancelar pedido',
        description: err.message,
      })
    }
  }

  const handleExcluirPedido = async (pedidoId: string, pedidoNumero: string) => {
    const confirma = window.confirm(`⚠️ ATENÇÃO: Deseja realmente EXCLUIR permanentemente o pedido ${pedidoNumero}? Todos os itens serão apagados e essa ação não pode ser desfeita.`)
    if (!confirma) return

    try {
      // Exclui itens do pedido primeiro
      await supabase.from('pedido_itens').delete().eq('pedido_id', pedidoId)

      // Exclui o cabeçalho do pedido
      const { error } = await supabase.from('pedidos').delete().eq('id', pedidoId)
      if (error) throw error

      toast({
        title: 'Pedido excluído! 🗑️',
        description: `O pedido ${pedidoNumero} foi removido com sucesso.`,
      })

      if (pedidoDetalhe && pedidoDetalhe.id === pedidoId) {
        setPedidoDetalhe(null)
      }

      await fetchPedidos()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir pedido',
        description: err.message,
      })
    }
  }

  useEffect(() => {
    fetchPedidos()
  }, [fetchPedidos])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vendas & Pedidos</h1>
          <p className="text-muted-foreground text-sm">
            Histórico de vendas realizadas, acompanhamento de faturamento e pagamentos
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/vendas/clientes">
            <Button
              variant="outline"
              className="border-orange-200 text-orange-600 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400 font-semibold gap-1.5"
            >
              <Users className="w-4 h-4" />
              Acompanhamento por Cliente
            </Button>
          </Link>
          <Button
            onClick={() => setModalNovaVendaOpen(true)}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20"
          >
            <Plus className="w-4 h-4 mr-1" />
            Registrar Nova Venda
          </Button>
        </div>
      </div>

      {/* KPIs Rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Faturamento Geral */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Faturamento Geral</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(kpis.faturamentoTotal)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {formatCurrency(kpis.faturamentoPago)} já recebidos
            </p>
          </CardContent>
        </Card>

        {/* Quantidade Total de Vendas */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Qtd. de Vendas</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{kpis.totalVendas}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {kpis.qtdPagas} pagas • {kpis.qtdPendentes} pendentes
            </p>
          </CardContent>
        </Card>

        {/* 🌟 PENDENTES DE PAGAMENTO */}
        <Card
          onClick={() => {
            setFiltroStatus(filtroStatus === 'PENDENTE' ? 'todos' : 'PENDENTE')
            setPage(0)
          }}
          className={cn(
            'cursor-pointer transition-all border-amber-300 dark:border-amber-800 hover:shadow-md',
            filtroStatus === 'PENDENTE'
              ? 'ring-2 ring-amber-500 bg-amber-50/90 dark:bg-amber-950/50'
              : 'bg-amber-50/30 dark:bg-amber-950/20'
          )}
          title="Clique para filtrar apenas pedidos pendentes"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <span>Pendentes de Pagto</span>
              {filtroStatus === 'PENDENTE' && (
                <span className="text-[10px] bg-amber-200 dark:bg-amber-900 px-1.5 py-0.2 rounded font-mono font-bold">
                  Filtro Ativo
                </span>
              )}
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 flex items-center justify-center shadow-sm">
              <Clock className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
              {formatCurrency(kpis.faturamentoPendente)}
            </div>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mt-1 flex items-center justify-between">
              <span>{kpis.qtdPendentes} pedido(s) aguardando</span>
              <span className="text-[10px] underline font-normal">ver lista →</span>
            </p>
          </CardContent>
        </Card>

        {/* Ticket Médio */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ticket Médio</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{formatCurrency(kpis.ticketMedio)}</div>
            <p className="text-xs text-muted-foreground mt-1">Média por pedido</p>
          </CardContent>
        </Card>

        {/* Lucro Bruto Estimado */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Lucro Bruto Estimado</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {formatCurrency(kpis.lucroTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Receita menos custos diretos</p>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por número do pedido ou observação..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filtro de Status de Pagamento */}
              <select
                value={filtroStatus}
                onChange={(e) => { setFiltroStatus(e.target.value); setPage(0) }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-medium"
              >
                <option value="todos">Todos os Pagamentos</option>
                <option value="PENDENTE">⏳ Somente Pendentes ({kpis.qtdPendentes})</option>
                <option value="PAGO">✅ Somente Pagos ({kpis.qtdPagas})</option>
              </select>

              {/* Filtro de Período */}
              <select
                value={filtroPeriodo}
                onChange={(e) => { setFiltroPeriodo(e.target.value); setPage(0) }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="hoje">☀️ Apenas Hoje</option>
                <option value="mes">📅 Este Mês</option>
                <option value="todos">🌐 Todo o Histórico</option>
              </select>

              <Button variant="outline" size="icon" onClick={fetchPedidos} title="Atualizar">
                <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Vendas */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nº Venda / Data</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Cliente</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Pagamento</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Total da Venda</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Lucro Estimado</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse rounded" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pedidos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <ShoppingCart className="w-10 h-10 text-muted-foreground/40" />
                      <p className="font-medium text-foreground">Nenhuma venda encontrada no período</p>
                      <p className="text-xs text-muted-foreground">Clique no botão abaixo para lançar sua primeira venda.</p>
                      <Button size="sm" onClick={() => setModalNovaVendaOpen(true)} className="mt-2">
                        + Registrar Venda
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                pedidos.map((ped) => {
                  const valorTotal = Number(ped.total || 0)
                  const lucro = Number(ped.lucro_bruto || 0)
                  const isPago = ped.status_pagamento === 'PAGO'

                  return (
                    <tr key={ped.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400 block">
                          {ped.numero}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(ped.created_at)}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{ped.cliente?.nome || 'Consumidor'}</p>
                        {ped.cliente?.cpf_cnpj && (
                          <span className="text-xs text-muted-foreground">{ped.cliente.cpf_cnpj}</span>
                        )}
                      </td>

                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                        <span className="text-xs font-medium">
                          {formaPagamentoLabels[ped.forma_pagamento || ''] || ped.forma_pagamento || 'PIX'}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold',
                          isPago
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        )}>
                          {isPago ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {isPago ? 'Pago' : 'Pendente'}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right font-bold text-foreground text-sm">
                        {formatCurrency(valorTotal)}
                      </td>

                      <td className="px-4 py-3 text-right hidden lg:table-cell">
                        <span className="text-xs font-semibold text-emerald-600">
                          +{formatCurrency(lucro)}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isPago && ped.status !== 'CANCELADO' && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={confirmandoId === ped.id}
                              onClick={() => handleConfirmarPagamento(ped.id, ped.numero)}
                              className="h-8 text-xs border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950 font-medium"
                              title="Marcar como Pago (Confirmar Recebimento)"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              {confirmandoId === ped.id ? 'Baixando...' : 'Receber'}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditarPedido(ped.id)}
                            className="h-8 text-xs hover:border-orange-300 hover:text-orange-600 dark:hover:text-orange-400 font-medium"
                            title="Editar Pedido, Alterar Status ou Incluir Produtos"
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1" /> Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPedidoDetalhe(ped)}
                            className="h-8 text-xs text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> Ver Itens
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleExcluirPedido(ped.id, ped.numero)}
                            className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            title="Excluir Pedido Permanentemente"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Mostrando {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} de {total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium">{page + 1} / {totalPages}</span>
              <Button variant="outline" size="icon" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Nova Venda */}
      <NovaVendaModal
        open={modalNovaVendaOpen}
        onClose={() => setModalNovaVendaOpen(false)}
        onSuccess={fetchPedidos}
      />

      {/* Modal Edição do Pedido / Alterar Status / Incluir Produtos */}
      <EditarPedidoModal
        open={modalEditarOpen}
        pedidoId={pedidoEditandoId}
        onClose={() => {
          setModalEditarOpen(false)
          setPedidoEditandoId(null)
        }}
        onSuccess={fetchPedidos}
      />

      {/* Modal Detalhes do Pedido / Itens */}
      {pedidoDetalhe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setPedidoDetalhe(null)} />
          <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col border border-border">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div>
                <h3 className="font-bold text-foreground">Detalhes da Venda {pedidoDetalhe.numero}</h3>
                <p className="text-xs text-muted-foreground">{formatDate(pedidoDetalhe.created_at)} — Cliente: {pedidoDetalhe.cliente?.nome}</p>
              </div>
              <button onClick={() => setPedidoDetalhe(null)} className="text-muted-foreground hover:text-foreground">✕</button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="text-left p-2">Item</th>
                      <th className="text-right p-2">Qtd</th>
                      <th className="text-right p-2">Unitário</th>
                      <th className="text-right p-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pedidoDetalhe.itens?.map((it) => (
                      <tr key={it.id}>
                        <td className="p-2">
                          <div className="font-medium text-foreground">{it.produto?.nome || it.descricao}</div>
                          {it.produto && (
                            <div className="text-[10px] text-muted-foreground font-mono flex items-center gap-1.5 mt-0.5">
                              <span className="bg-muted px-1.5 py-0.2 rounded">{it.produto.codigo}</span>
                              <span>{it.produto.categoria}</span>
                            </div>
                          )}
                        </td>
                        <td className="p-2 text-right">{it.quantidade} {it.unidade}</td>
                        <td className="p-2 text-right">{formatCurrency(it.preco_unitario)}</td>
                        <td className="p-2 text-right font-semibold">{formatCurrency(it.total_item)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Alerta de Pagamento Pendente e Ação no Modal */}
              {pedidoDetalhe.status_pagamento === 'PENDENTE' && (
                <div className="flex items-center justify-between p-3.5 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-800">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Pagamento Pendente
                      </p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400">
                        Este pedido ainda não teve o recebimento confirmado.
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={confirmandoId === pedidoDetalhe.id}
                    onClick={() => handleConfirmarPagamento(pedidoDetalhe.id, pedidoDetalhe.numero)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 font-semibold shadow-sm"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                    {confirmandoId === pedidoDetalhe.id ? 'Confirmando...' : 'Confirmar Pagamento'}
                  </Button>
                </div>
              )}

              <div className="flex justify-between items-center text-sm font-bold border-t pt-2">
                <span>Total da Venda:</span>
                <span className="text-lg text-orange-600 dark:text-orange-400">{formatCurrency(pedidoDetalhe.total)}</span>
              </div>

              {pedidoDetalhe.observacoes && (
                <div className="p-3 bg-muted/40 rounded text-xs text-muted-foreground">
                  <strong>Observações:</strong> {pedidoDetalhe.observacoes}
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t flex items-center justify-between bg-card">
              <div className="flex items-center gap-2">
                {pedidoDetalhe.status !== 'CANCELADO' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancelarPedidoDireto(pedidoDetalhe.id, pedidoDetalhe.numero)}
                    className="text-xs text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 h-8 font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Cancelar
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExcluirPedido(pedidoDetalhe.id, pedidoDetalhe.numero)}
                  className="text-xs text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 h-8 font-medium"
                  title="Excluir permanentemente este pedido"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  Excluir
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const id = pedidoDetalhe.id
                    setPedidoDetalhe(null)
                    handleEditarPedido(id)
                  }}
                  className="text-xs h-8 border-orange-200 text-orange-600 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400 font-semibold"
                >
                  <Pencil className="w-3.5 h-3.5 mr-1" />
                  Editar / Incluir Produtos
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPedidoDetalhe(null)} className="h-8 text-xs">
                  Fechar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
