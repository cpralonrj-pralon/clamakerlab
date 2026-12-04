import { useState, useEffect, useCallback } from 'react'
import {
  Package, ArrowDownRight, ArrowUpRight, AlertTriangle, RefreshCw,
  Plus, History, ShieldAlert, Undo2, Filter, Search, ChevronLeft, ChevronRight
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatNumber, formatDateTime, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MovimentacaoModal } from './MovimentacaoModal'
import { EstornoModal } from './EstornoModal'
import type { Material, EstoqueMovimentacao, MovimentacaoTipo } from '@/types/database'

const PAGE_SIZE = 10

const tipoBadges: Record<MovimentacaoTipo, { label: string; className: string }> = {
  ENTRADA: { label: 'Entrada', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  SAIDA: { label: 'Saída', className: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
  RESERVA: { label: 'Reserva', className: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  CONSUMO: { label: 'Consumo', className: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
  PERDA: { label: 'Perda', className: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300' },
  AJUSTE: { label: 'Ajuste', className: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
  ESTORNO: { label: 'Estorno', className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300' },
  DEVOLUCAO: { label: 'Devolução', className: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' },
}

export default function EstoquePage() {
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'posicao' | 'historico'>('posicao')

  // Dados
  const [materiais, setMateriais] = useState<Material[]>([])
  const [movimentacoes, setMovimentacoes] = useState<EstoqueMovimentacao[]>([])
  const [loading, setLoading] = useState(true)

  // Filtros Posição
  const [searchPosicao, setSearchPosicao] = useState('')
  const [pagePosicao, setPagePosicao] = useState(0)

  // Filtros Histórico
  const [searchHistorico, setSearchHistorico] = useState('')
  const [tipoFilter, setTipoFilter] = useState<string>('')
  const [pageHistorico, setPageHistorico] = useState(0)
  const [totalHistorico, setTotalHistorico] = useState(0)

  // Modais
  const [modalMovOpen, setModalMovOpen] = useState(false)
  const [modalEstornoOpen, setModalEstornoOpen] = useState(false)
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null)
  const [selectedMov, setSelectedMov] = useState<EstoqueMovimentacao | null>(null)

  // Carrega materiais e posição de estoque
  const fetchMateriais = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('materiais')
      .select('*')
      .order('nome')

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao carregar estoque', description: error.message })
    } else {
      setMateriais((data as Material[]) ?? [])
    }
    setLoading(false)
  }, [toast])

  // Carrega histórico de movimentações com paginação e joins
  const fetchMovimentacoes = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('estoque_movimentacoes')
      .select('*, material:materiais(id, nome, codigo, unidade)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(pageHistorico * PAGE_SIZE, (pageHistorico + 1) * PAGE_SIZE - 1)

    if (tipoFilter) {
      query = query.eq('tipo', tipoFilter)
    }

    if (searchHistorico.trim()) {
      query = query.ilike('motivo', `%${searchHistorico.trim()}%`)
    }

    const { data, count, error } = await query

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao carregar extrato', description: error.message })
    } else {
      setMovimentacoes((data as EstoqueMovimentacao[]) ?? [])
      setTotalHistorico(count ?? 0)
    }
    setLoading(false)
  }, [pageHistorico, tipoFilter, searchHistorico, toast])

  useEffect(() => {
    fetchMateriais()
  }, [fetchMateriais])

  useEffect(() => {
    if (activeTab === 'historico') {
      fetchMovimentacoes()
    }
  }, [activeTab, fetchMovimentacoes])

  const handleRefresh = () => {
    fetchMateriais()
    if (activeTab === 'historico') fetchMovimentacoes()
  }

  // Cálculos de KPI consolidados
  const totalItensEstoque = materiais.length
  const totalValorEmEstoque = materiais.reduce((acc, m) => {
    const qtd = Number(m.estoque_atual || 0)
    const custo = Number(m.custo_medio || 0)
    return acc + qtd * custo
  }, 0)

  const itensAbaixoDoMinimo = materiais.filter((m) => {
    return Number(m.estoque_atual || 0) <= Number(m.estoque_minimo || 0)
  }).length

  const itensReservados = materiais.reduce((acc, m) => acc + (Number(m.estoque_reservado) > 0 ? 1 : 0), 0)

  // Filtragem local da posição
  const filteredMateriais = materiais.filter((m) => {
    if (!searchPosicao) return true
    const term = searchPosicao.toLowerCase()
    return m.nome.toLowerCase().includes(term) || m.codigo.toLowerCase().includes(term)
  })

  const totalPagesPosicao = Math.ceil(filteredMateriais.length / PAGE_SIZE)
  const paginatedMateriais = filteredMateriais.slice(
    pagePosicao * PAGE_SIZE,
    (pagePosicao + 1) * PAGE_SIZE
  )

  const totalPagesHistorico = Math.ceil(totalHistorico / PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestão de Estoque 360°</h1>
          <p className="text-muted-foreground text-sm">
            Movimentações atômicas, rastreamento de perdas e recálculo de custo médio ponderado
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handleRefresh} title="Atualizar">
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </Button>
          <Button
            onClick={() => {
              setSelectedMaterial(null)
              setModalMovOpen(true)
            }}
          >
            <Plus className="w-4 h-4" />
            Nova Movimentação
          </Button>
        </div>
      </div>

      {/* Cards de KPIs de Estoque */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valor em Estoque</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(totalValorEmEstoque)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Valorizado a custo médio ponderado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Itens Cadastrados</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{totalItensEstoque}</div>
            <p className="text-xs text-muted-foreground mt-1">Materiais e insumos monitorados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Alerta de Ponto de Pedido</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600">{itensAbaixoDoMinimo}</div>
            <p className="text-xs text-muted-foreground mt-1">Itens com saldo igual ou abaixo do mínimo</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Materiais com Reserva</CardTitle>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{itensReservados}</div>
            <p className="text-xs text-muted-foreground mt-1">Alocados para ordens de produção</p>
          </CardContent>
        </Card>
      </div>

      {/* Navegação por Abas */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('posicao')}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeTab === 'posicao'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <Package className="w-4 h-4" />
          Posição de Estoque
        </button>
        <button
          onClick={() => setActiveTab('historico')}
          className={cn(
            'flex items-center gap-2 px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
            activeTab === 'historico'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          <History className="w-4 h-4" />
          Extrato e Movimentações (Auditoria)
        </button>
      </div>

      {/* ABA 1: POSIÇÃO DE ESTOQUE */}
      {activeTab === 'posicao' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Filtrar por nome ou código do material..."
                  value={searchPosicao}
                  onChange={(e) => {
                    setSearchPosicao(e.target.value)
                    setPagePosicao(0)
                  }}
                  className="pl-9"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Insumo / Material</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Físico</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Reservado</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Disponível</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Custo Médio</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Total Imobilizado</th>
                    <th className="text-center px-4 py-3 font-medium text-muted-foreground">Situação</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Ação Rápida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading && materiais.length === 0 ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 8 }).map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-muted animate-pulse rounded" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : paginatedMateriais.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                        Nenhum material encontrado no estoque.
                      </td>
                    </tr>
                  ) : (
                    paginatedMateriais.map((m) => {
                      const fisico = Number(m.estoque_atual || 0)
                      const reservado = Number(m.estoque_reservado || 0)
                      const disponivel = fisico - reservado
                      const minimo = Number(m.estoque_minimo || 0)
                      const custo = Number(m.custo_medio || 0)
                      const imobilizado = fisico * custo
                      const abaixoMinimo = fisico <= minimo

                      return (
                        <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs text-muted-foreground block">{m.codigo}</span>
                            <span className="font-medium text-foreground">{m.nome}</span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatNumber(fisico)} {m.unidade}
                          </td>
                          <td className="px-4 py-3 text-right text-amber-600 font-medium">
                            {reservado > 0 ? `${formatNumber(reservado)} ${m.unidade}` : '—'}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            <span className={cn(disponivel <= 0 ? 'text-destructive' : 'text-emerald-600')}>
                              {formatNumber(disponivel)} {m.unidade}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">
                            {formatCurrency(custo)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-foreground hidden lg:table-cell">
                            {formatCurrency(imobilizado)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {abaixoMinimo ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                <AlertTriangle className="w-3 h-3" /> Reposição
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Regular
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedMaterial(m)
                                setModalMovOpen(true)
                              }}
                            >
                              Movimentar
                            </Button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginação Posição */}
            {totalPagesPosicao > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Página {pagePosicao + 1} de {totalPagesPosicao}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pagePosicao === 0}
                    onClick={() => setPagePosicao((p) => p - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pagePosicao >= totalPagesPosicao - 1}
                    onClick={() => setPagePosicao((p) => p + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ABA 2: EXTRATO CONTÁBIL DE MOVIMENTAÇÕES (APPEND-ONLY) */}
      {activeTab === 'historico' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Filtrar por justificativa, NF ou documento..."
                    value={searchHistorico}
                    onChange={(e) => {
                      setSearchHistorico(e.target.value)
                      setPageHistorico(0)
                    }}
                    className="pl-9"
                  />
                </div>
                <select
                  value={tipoFilter}
                  onChange={(e) => {
                    setTipoFilter(e.target.value)
                    setPageHistorico(0)
                  }}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Todos os tipos</option>
                  <option value="ENTRADA">Entrada</option>
                  <option value="SAIDA">Saída</option>
                  <option value="CONSUMO">Consumo</option>
                  <option value="PERDA">Perda</option>
                  <option value="RESERVA">Reserva</option>
                  <option value="AJUSTE">Ajuste</option>
                  <option value="DEVOLUCAO">Devolução</option>
                  <option value="ESTORNO">Estorno</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Data/Hora</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Material</th>
                    <th className="text-center px-4 py-3 font-medium text-muted-foreground">Operação</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Quantidade</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Custo Unitário</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Saldo (Ant ➔ Pós)</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Motivo / Documento</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Auditoria</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading && movimentacoes.length === 0 ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 8 }).map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-muted animate-pulse rounded" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : movimentacoes.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                        Nenhuma movimentação registrada.
                      </td>
                    </tr>
                  ) : (
                    movimentacoes.map((mov) => {
                      const badge = tipoBadges[mov.tipo] || { label: mov.tipo, className: 'bg-muted' }
                      const canEstornar = mov.tipo !== 'ESTORNO' && !mov.estorno_de

                      return (
                        <tr key={mov.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground">
                            {formatDateTime(mov.created_at)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs text-muted-foreground block">
                              {mov.material?.codigo}
                            </span>
                            <span className="font-medium text-foreground">{mov.material?.nome}</span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold', badge.className)}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatNumber(mov.quantidade)} {mov.material?.unidade}
                          </td>
                          <td className="px-4 py-3 text-right text-muted-foreground hidden md:table-cell">
                            {formatCurrency(mov.custo_unitario)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground hidden lg:table-cell">
                            {formatNumber(mov.saldo_anterior)} ➔ <span className="font-semibold text-foreground">{formatNumber(mov.saldo_posterior)}</span>
                          </td>
                          <td className="px-4 py-3 text-xs max-w-xs truncate" title={mov.motivo || ''}>
                            {mov.motivo || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {canEstornar && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                onClick={() => {
                                  setSelectedMov(mov)
                                  setModalEstornoOpen(true)
                                }}
                                title="Estornar esta movimentação de forma rastreável"
                              >
                                <Undo2 className="w-3.5 h-3.5 mr-1" /> Estornar
                              </Button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginação Histórico */}
            {totalPagesHistorico > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Página {pageHistorico + 1} de {totalPagesHistorico} (Total: {totalHistorico} lançamentos)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pageHistorico === 0}
                    onClick={() => setPageHistorico((p) => p - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={pageHistorico >= totalPagesHistorico - 1}
                    onClick={() => setPageHistorico((p) => p + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Modais */}
      <MovimentacaoModal
        open={modalMovOpen}
        onClose={() => {
          setModalMovOpen(false)
          setSelectedMaterial(null)
        }}
        materiais={materiais}
        materialPreselecionado={selectedMaterial}
        onSuccess={handleRefresh}
      />

      <EstornoModal
        open={modalEstornoOpen}
        onClose={() => {
          setModalEstornoOpen(false)
          setSelectedMov(null)
        }}
        movimentacao={selectedMov}
        onSuccess={handleRefresh}
      />
    </div>
  )
}
