import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Users, Calendar, TrendingUp, DollarSign, ShoppingCart, Search,
  RefreshCw, ChevronRight, Award, Clock, CheckCircle2, Eye,
  ArrowLeft, ArrowUpRight, Filter, ChevronDown, ChevronUp
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area
} from 'recharts'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Pedido } from '@/types/database'

interface ClienteMetrica {
  clienteId: string
  nome: string
  tipo: string
  cpfCnpj?: string | null
  totalVendas: number
  qtdPedidos: number
  lucroTotal: number
  ticketMedio: number
  ultimaCompra: string
  qtdPagos: number
  qtdPendentes: number
  valorPendente: number
  pedidos: Pedido[]
}

export default function VendasPorClientePage() {
  const { toast } = useToast()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [pedidosRaw, setPedidosRaw] = useState<Pedido[]>([])

  // Filtros de acompanhamento
  const [visao, setVisao] = useState<'dia' | 'mes'>('mes')
  const [dataSelecionada, setDataSelecionada] = useState<string>(new Date().toISOString().split('T')[0])
  const [mesSelecionado, setMesSelecionado] = useState<string>(() => {
    const hoje = new Date()
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`
  })
  const [buscaCliente, setBuscaCliente] = useState('')
  const [clienteExpandidoId, setClienteExpandidoId] = useState<string | null>(null)
  const [clienteDetalhesModal, setClienteDetalhesModal] = useState<ClienteMetrica | null>(null)

  // Carrega todas as vendas com seus clientes e itens
  const fetchVendas = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('pedidos')
        .select('*, cliente:clientes(id, nome, tipo, cpf_cnpj, email, celular), itens:pedido_itens(*, produto:produtos(id, nome, codigo, categoria))')
        .order('created_at', { ascending: false })

      if (error) throw error
      setPedidosRaw((data as Pedido[]) || [])
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar dados de vendas por cliente',
        description: err.message,
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchVendas()
  }, [fetchVendas])

  // Filtra pedidos pelo período ativo (Dia ou Mês)
  const pedidosFiltradosPorPeriodo = useMemo(() => {
    return pedidosRaw.filter((p) => {
      // Ignora pedidos cancelados na consolidação de vendas
      if (p.status === 'CANCELADO') return false

      const dataRef = p.data_venda || (p.created_at ? p.created_at.split('T')[0] : '')
      if (!dataRef) return false

      if (visao === 'dia') {
        return dataRef === dataSelecionada
      } else {
        // Formato YYYY-MM
        const mesPed = dataRef.substring(0, 7)
        if (mesSelecionado === 'todos') return true
        return mesPed === mesSelecionado
      }
    })
  }, [pedidosRaw, visao, dataSelecionada, mesSelecionado])

  // Agrega dados por cliente
  const clientesMetricas = useMemo(() => {
    const mapa = new Map<string, ClienteMetrica>()

    for (const ped of pedidosFiltradosPorPeriodo) {
      const clienteId = ped.cliente?.id || ped.cliente_id || 'sem-cliente'
      const nome = ped.cliente?.nome || 'Consumidor Final (Balcão)'
      const tipo = ped.cliente?.tipo || 'PF'
      const cpfCnpj = ped.cliente?.cpf_cnpj || null
      const valorTotal = Number(ped.total || 0)
      const lucro = Number(ped.lucro_bruto || 0)
      const dataCompra = ped.data_venda || (ped.created_at ? ped.created_at.split('T')[0] : '')
      const isPendente = ped.status_pagamento === 'PENDENTE'

      if (!mapa.has(clienteId)) {
        mapa.set(clienteId, {
          clienteId,
          nome,
          tipo,
          cpfCnpj,
          totalVendas: 0,
          qtdPedidos: 0,
          lucroTotal: 0,
          ticketMedio: 0,
          ultimaCompra: dataCompra,
          qtdPagos: 0,
          qtdPendentes: 0,
          valorPendente: 0,
          pedidos: [],
        })
      }

      const cm = mapa.get(clienteId)!
      cm.totalVendas += valorTotal
      cm.qtdPedidos += 1
      cm.lucroTotal += lucro
      cm.pedidos.push(ped)

      if (isPendente) {
        cm.qtdPendentes += 1
        cm.valorPendente += valorTotal
      } else {
        cm.qtdPagos += 1
      }

      if (dataCompra > cm.ultimaCompra) {
        cm.ultimaCompra = dataCompra
      }
    }

    const lista = Array.from(mapa.values())

    // Calcula ticket médio
    lista.forEach((c) => {
      c.ticketMedio = c.qtdPedidos > 0 ? c.totalVendas / c.qtdPedidos : 0
    })

    // Ordena pelo maior faturamento
    return lista.sort((a, b) => b.totalVendas - a.totalVendas)
  }, [pedidosFiltradosPorPeriodo])

  // Filtra por termo de busca
  const clientesExibidos = useMemo(() => {
    if (!buscaCliente.trim()) return clientesMetricas
    const termo = buscaCliente.toLowerCase()
    return clientesMetricas.filter(
      (c) =>
        c.nome.toLowerCase().includes(termo) ||
        (c.cpfCnpj && c.cpfCnpj.includes(termo))
    )
  }, [clientesMetricas, buscaCliente])

  // KPIs consolidados do período selecionado
  const kpis = useMemo(() => {
    const totalFaturamento = clientesMetricas.reduce((acc, c) => acc + c.totalVendas, 0)
    const totalLucro = clientesMetricas.reduce((acc, c) => acc + c.lucroTotal, 0)
    const totalPedidos = clientesMetricas.reduce((acc, c) => acc + c.qtdPedidos, 0)
    const clientesCompras = clientesMetricas.length
    const totalPendente = clientesMetricas.reduce((acc, c) => acc + c.valorPendente, 0)
    const ticketMedio = clientesCompras > 0 ? totalFaturamento / clientesCompras : 0
    const topCliente = clientesMetricas[0] || null

    return {
      totalFaturamento,
      totalLucro,
      totalPedidos,
      clientesCompras,
      totalPendente,
      ticketMedio,
      topCliente,
    }
  }, [clientesMetricas])

  // Dados para o Gráfico de Vendas
  const dadosGrafico = useMemo(() => {
    if (visao === 'dia') {
      // No dia: ranking dos clientes que compraram
      return clientesMetricas.slice(0, 8).map((c) => ({
        nome: c.nome.length > 15 ? c.nome.substring(0, 15) + '...' : c.nome,
        valor: c.totalVendas,
        pedidos: c.qtdPedidos,
      }))
    } else {
      // No mês: evolução diária das vendas agregadas
      const mapaDias = new Map<string, number>()
      pedidosFiltradosPorPeriodo.forEach((p) => {
        const d = p.data_venda || (p.created_at ? p.created_at.split('T')[0] : '')
        if (!d) return
        const diaFormatado = d.split('-')[2] + '/' + d.split('-')[1]
        mapaDias.set(diaFormatado, (mapaDias.get(diaFormatado) || 0) + Number(p.total || 0))
      })

      return Array.from(mapaDias.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([dia, total]) => ({
          dia,
          faturamento: total,
        }))
    }
  }, [visao, clientesMetricas, pedidosFiltradosPorPeriodo])

  // Opções de Meses dinâmicas encontradas nas vendas
  const mesesDisponiveis = useMemo(() => {
    const set = new Set<string>()
    pedidosRaw.forEach((p) => {
      const d = p.data_venda || (p.created_at ? p.created_at.split('T')[0] : '')
      if (d && d.length >= 7) set.add(d.substring(0, 7))
    })
    const lista = Array.from(set).sort().reverse()
    return lista
  }, [pedidosRaw])

  return (
    <div className="space-y-6 pb-12">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/pedidos"
              className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar para Vendas & Pedidos
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <Users className="w-5 h-5" />
            </div>
            Acompanhamento de Vendas por Cliente
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Métricas diárias e mensais de compras, faturamento e recorrência de cada cliente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor de Modo: Dia vs Mês */}
          <div className="inline-flex rounded-lg border border-border p-1 bg-card shadow-sm">
            <button
              onClick={() => setVisao('dia')}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5',
                visao === 'dia'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Calendar className="w-3.5 h-3.5" />
              Visão Diária (Dia)
            </button>
            <button
              onClick={() => setVisao('mes')}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5',
                visao === 'mes'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Visão Mensal (Mês)
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchVendas}
            className="h-9 gap-1.5"
            title="Atualizar dados"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Barra de Filtros e Período */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {visao === 'dia' ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Data do Dia:</span>
                    <Input
                      type="date"
                      value={dataSelecionada}
                      onChange={(e) => setDataSelecionada(e.target.value)}
                      className="h-9 w-40 text-xs font-medium"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDataSelecionada(new Date().toISOString().split('T')[0])}
                      className="h-9 text-xs"
                    >
                      Hoje
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const d = new Date()
                        d.setDate(d.getDate() - 1)
                        setDataSelecionada(d.toISOString().split('T')[0])
                      }}
                      className="h-9 text-xs"
                    >
                      Ontem
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">Mês de Referência:</span>
                  <select
                    value={mesSelecionado}
                    onChange={(e) => setMesSelecionado(e.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="todos">🌐 Todo o Histórico Acumulado</option>
                    {mesesDisponiveis.map((m) => {
                      const [ano, mes] = m.split('-')
                      const nomesMeses = [
                        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
                        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
                      ]
                      const nomeMes = nomesMeses[parseInt(mes, 10) - 1] || mes
                      return (
                        <option key={m} value={m}>
                          📅 {nomeMes} de {ano}
                        </option>
                      )
                    })}
                  </select>
                </div>
              )}
            </div>

            {/* Campo de Busca de Cliente */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar cliente por nome ou CPF..."
                value={buscaCliente}
                onChange={(e) => setBuscaCliente(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Métricas (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Faturamento do Período */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {visao === 'dia' ? 'Faturamento do Dia' : 'Faturamento do Mês'}
            </CardTitle>
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(kpis.totalFaturamento)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center justify-between">
              <span>{kpis.totalPedidos} pedido(s) realizados</span>
              <span className="font-semibold text-emerald-600">Lucro: {formatCurrency(kpis.totalLucro)}</span>
            </p>
          </CardContent>
        </Card>

        {/* Clientes Ativos com Compras */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Clientes que Compraram
            </CardTitle>
            <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {kpis.clientesCompras}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {visao === 'dia' ? 'Clientes ativos na data' : 'Clientes com compras no mês'}
            </p>
          </CardContent>
        </Card>

        {/* Ticket Médio por Cliente */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Ticket Médio por Cliente
            </CardTitle>
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(kpis.ticketMedio)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Média gasta por cliente no período
            </p>
          </CardContent>
        </Card>

        {/* Principal Cliente do Período */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Cliente Principal (Top 1)
            </CardTitle>
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Award className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-base font-bold text-foreground truncate" title={kpis.topCliente?.nome || 'Nenhum'}>
              {kpis.topCliente?.nome || '—'}
            </div>
            <p className="text-xs text-orange-600 dark:text-orange-400 font-semibold mt-1">
              {kpis.topCliente ? `${formatCurrency(kpis.topCliente.totalVendas)} (${kpis.topCliente.qtdPedidos} pedidos)` : 'Sem vendas no período'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico do Período */}
      {dadosGrafico.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span>
                {visao === 'dia'
                  ? 'Faturamento por Cliente no Dia Selecionado'
                  : 'Evolução Diária de Vendas dos Clientes no Mês'}
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                {visao === 'dia' ? `${clientesMetricas.length} cliente(s)` : `${mesSelecionado}`}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              {visao === 'dia' ? (
                <BarChart data={dadosGrafico} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="nome" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(Number(val)), 'Total Comprado']}
                    labelFormatter={(label) => `Cliente: ${label}`}
                  />
                  <Bar dataKey="valor" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={dadosGrafico} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="corVendasCliente" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip formatter={(val: any) => [formatCurrency(Number(val)), 'Total Faturado no Dia']} />
                  <Area
                    type="monotone"
                    dataKey="faturamento"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#corVendasCliente)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Tabela Detalhada por Cliente */}
      <Card>
        <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Detalhamento de Vendas por Cliente
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ranking consolidado no período: {clientesExibidos.length} cliente(s) listado(s).
            </p>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs">
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Pos / Cliente</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Pedidos</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Total Comprado</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground hidden sm:table-cell">Ticket Médio</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground hidden md:table-cell">Lucro Estimado</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Status Pagto</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground text-sm">
                    Carregando acompanhamento de vendas...
                  </td>
                </tr>
              ) : clientesExibidos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Nenhuma venda registrada para clientes no período selecionado.
                  </td>
                </tr>
              ) : (
                clientesExibidos.map((cli, idx) => {
                  const participacao = kpis.totalFaturamento > 0 ? (cli.totalVendas / kpis.totalFaturamento) * 100 : 0
                  const isExpandido = clienteExpandidoId === cli.clienteId

                  return (
                    <>
                      <tr key={cli.clienteId} className="hover:bg-muted/30 transition-colors">
                        {/* Posição e Nome */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className={cn(
                              'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0',
                              idx === 0
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : idx === 1
                                ? 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
                                : idx === 2
                                ? 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300'
                                : 'bg-muted text-muted-foreground'
                            )}>
                              {idx + 1}
                            </span>
                            <div>
                              <p className="font-semibold text-foreground text-sm">{cli.nome}</p>
                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <span className="bg-muted px-1.5 py-0.2 rounded font-mono text-[10px]">{cli.tipo}</span>
                                {cli.cpfCnpj && <span>{cli.cpfCnpj}</span>}
                                <span>• Última compra: {formatDate(cli.ultimaCompra)}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Qtd Pedidos */}
                        <td className="px-3 py-3 text-center">
                          <span className="font-bold text-foreground text-sm">{cli.qtdPedidos}</span>
                          <span className="text-[10px] text-muted-foreground block">pedido(s)</span>
                        </td>

                        {/* Total Comprado e barra de participação */}
                        <td className="px-4 py-3 text-right">
                          <span className="font-bold text-orange-600 dark:text-orange-400 text-sm block">
                            {formatCurrency(cli.totalVendas)}
                          </span>
                          <div className="flex items-center justify-end gap-1.5 mt-0.5">
                            <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-orange-500 rounded-full"
                                style={{ width: `${Math.min(100, Math.max(5, participacao))}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-medium">
                              {participacao.toFixed(1)}%
                            </span>
                          </div>
                        </td>

                        {/* Ticket Médio */}
                        <td className="px-4 py-3 text-right hidden sm:table-cell text-xs font-medium text-foreground">
                          {formatCurrency(cli.ticketMedio)}
                        </td>

                        {/* Lucro Estimado */}
                        <td className="px-4 py-3 text-right hidden md:table-cell">
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(cli.lucroTotal)}
                          </span>
                        </td>

                        {/* Status de Pagamento */}
                        <td className="px-3 py-3 text-center">
                          {cli.qtdPendentes > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              <Clock className="w-3 h-3" />
                              {cli.qtdPendentes} pendente(s)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              100% Pago
                            </span>
                          )}
                        </td>

                        {/* Ações */}
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setClienteExpandidoId(isExpandido ? null : cli.clienteId)}
                              className="h-8 text-xs font-medium gap-1"
                            >
                              {isExpandido ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" /> Ocultar
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" /> Pedidos ({cli.qtdPedidos})
                                </>
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setClienteDetalhesModal(cli)}
                              className="h-8 text-xs text-muted-foreground hover:text-foreground"
                              title="Ver ficha completa do cliente"
                            >
                              <Eye className="w-3.5 h-3.5 mr-1" /> Ficha
                            </Button>
                          </div>
                        </td>
                      </tr>

                      {/* Linha Expandida de Pedidos do Cliente */}
                      {isExpandido && (
                        <tr className="bg-muted/20">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                              <h4 className="text-xs font-bold text-foreground flex items-center justify-between">
                                <span>Histórico de Pedidos no Período — {cli.nome}</span>
                                <span className="text-[11px] text-muted-foreground font-normal">
                                  {cli.pedidos.length} pedido(s) vinculados
                                </span>
                              </h4>

                              <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                  <thead className="bg-muted/40 border-b border-border">
                                    <tr>
                                      <th className="text-left p-2">Nº Pedido</th>
                                      <th className="text-left p-2">Data da Venda</th>
                                      <th className="text-left p-2">Forma Pagto</th>
                                      <th className="text-center p-2">Pagamento</th>
                                      <th className="text-right p-2">Itens</th>
                                      <th className="text-right p-2">Total</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border">
                                    {cli.pedidos.map((ped) => (
                                      <tr key={ped.id} className="hover:bg-muted/30">
                                        <td className="p-2 font-mono font-bold text-orange-600 dark:text-orange-400">
                                          {ped.numero}
                                        </td>
                                        <td className="p-2 text-muted-foreground">
                                          {formatDate(ped.data_venda || ped.created_at)}
                                        </td>
                                        <td className="p-2 text-muted-foreground">
                                          {ped.forma_pagamento || 'PIX'}
                                        </td>
                                        <td className="p-2 text-center">
                                          <span className={cn(
                                            'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                                            ped.status_pagamento === 'PAGO'
                                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                          )}>
                                            {ped.status_pagamento === 'PAGO' ? 'Pago' : 'Pendente'}
                                          </span>
                                        </td>
                                        <td className="p-2 text-right text-muted-foreground">
                                          {ped.itens?.length || 1} item(ns)
                                        </td>
                                        <td className="p-2 text-right font-bold text-foreground">
                                          {formatCurrency(Number(ped.total || 0))}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Ficha Completa do Cliente */}
      {clienteDetalhesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setClienteDetalhesModal(null)} />
          <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col border border-border">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
              <div>
                <h3 className="font-bold text-foreground text-base">Ficha do Cliente: {clienteDetalhesModal.nome}</h3>
                <p className="text-xs text-muted-foreground">
                  Tipo: {clienteDetalhesModal.tipo} {clienteDetalhesModal.cpfCnpj ? `| Documento: ${clienteDetalhesModal.cpfCnpj}` : ''}
                </p>
              </div>
              <button
                onClick={() => setClienteDetalhesModal(null)}
                className="text-muted-foreground hover:text-foreground text-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {/* Resumo Financeiro do Cliente */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg border border-border bg-muted/20 text-center">
                  <p className="text-[11px] text-muted-foreground font-semibold">Total em Compras</p>
                  <p className="text-lg font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                    {formatCurrency(clienteDetalhesModal.totalVendas)}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-border bg-muted/20 text-center">
                  <p className="text-[11px] text-muted-foreground font-semibold">Qtd. de Pedidos</p>
                  <p className="text-lg font-bold text-foreground mt-0.5">
                    {clienteDetalhesModal.qtdPedidos}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-border bg-muted/20 text-center">
                  <p className="text-[11px] text-muted-foreground font-semibold">Lucro Gerado</p>
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    +{formatCurrency(clienteDetalhesModal.lucroTotal)}
                  </p>
                </div>
              </div>

              {/* Relação de Pedidos e Peças */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-foreground">Pedidos do Cliente</h4>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 border-b">
                      <tr>
                        <th className="text-left p-2.5">Pedido</th>
                        <th className="text-left p-2.5">Data</th>
                        <th className="text-left p-2.5">Itens Comprados</th>
                        <th className="text-center p-2.5">Pagamento</th>
                        <th className="text-right p-2.5">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {clienteDetalhesModal.pedidos.map((ped) => (
                        <tr key={ped.id} className="hover:bg-muted/30">
                          <td className="p-2.5 font-mono font-bold text-orange-600 dark:text-orange-400">
                            {ped.numero}
                          </td>
                          <td className="p-2.5 text-muted-foreground">
                            {formatDate(ped.data_venda || ped.created_at)}
                          </td>
                          <td className="p-2.5">
                            {ped.itens && ped.itens.length > 0 ? (
                              <div className="space-y-0.5">
                                {ped.itens.map((it) => (
                                  <div key={it.id} className="text-[11px] text-foreground">
                                    • {it.quantidade}x {it.descricao || it.produto?.nome}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">1 item</span>
                            )}
                          </td>
                          <td className="p-2.5 text-center">
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] font-semibold',
                              ped.status_pagamento === 'PAGO'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            )}>
                              {ped.status_pagamento === 'PAGO' ? 'Pago' : 'Pendente'}
                            </span>
                          </td>
                          <td className="p-2.5 text-right font-bold text-foreground">
                            {formatCurrency(Number(ped.total || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-border flex justify-end bg-card">
              <Button variant="outline" size="sm" onClick={() => setClienteDetalhesModal(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
