import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Disc, Plus, Search, Filter, RefreshCw, AlertTriangle, Scale,
  ArrowDownRight, Edit2, Trash2, LayoutGrid, Table as TableIcon,
  Package, Thermometer, MapPin, CheckCircle2, DollarSign, Clock,
  History, Sparkles, Layers
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatDate, formatDateTime, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FilamentoModal } from './FilamentoModal'
import { ConsumoModal } from './ConsumoModal'
import { EntradaModal } from './EntradaModal'
import { PesagemModal } from './PesagemModal'
import type { FilamentoItem, FilamentoMeta } from './types'

// Filamentos padrão para inicializar o laboratório se o banco estiver vazio
const FILAMENTOS_PADRAO_INICIAIS = [
  {
    codigo: 'FIL-PLA-001',
    nome: 'PLA Preto Clássico - Voolt3D 1.75mm',
    meta: {
      tipo_material: 'PLA',
      cor_nome: 'Preto Clássico',
      cor_hex: '#18181b',
      marca: 'Voolt3D',
      diametro: '1.75mm',
      temp_bico: '200-220°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 2,
      peso_aberto_g: 750,
      localizacao: 'Armário A1 (Dry Box)',
    },
    preco_kg: 99.99,
  },
  {
    codigo: 'FIL-PLA-002',
    nome: 'PLA Branco Neve - Voolt3D 1.75mm',
    meta: {
      tipo_material: 'PLA',
      cor_nome: 'Branco Neve',
      cor_hex: '#f8fafc',
      marca: 'Voolt3D',
      diametro: '1.75mm',
      temp_bico: '200-220°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 1,
      peso_aberto_g: 620,
      localizacao: 'Armário A1 (Dry Box)',
    },
    preco_kg: 99.99,
  },
  {
    codigo: 'FIL-PLA-003',
    nome: 'PLA Cinza Espacial - PrintaLot 1.75mm',
    meta: {
      tipo_material: 'PLA',
      cor_nome: 'Cinza Espacial',
      cor_hex: '#64748b',
      marca: 'PrintaLot',
      diametro: '1.75mm',
      temp_bico: '205-225°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 1,
      peso_aberto_g: 840,
      localizacao: 'Armário A2',
    },
    preco_kg: 99.99,
  },
  {
    codigo: 'FIL-PLA-004',
    nome: 'PLA Silk Ouro Dourado - Esun 1.75mm',
    meta: {
      tipo_material: 'PLA Silk',
      cor_nome: 'Ouro Dourado Silk',
      cor_hex: '#d97706',
      marca: 'Esun',
      diametro: '1.75mm',
      temp_bico: '210-225°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 1,
      peso_aberto_g: 480,
      localizacao: 'Caixa com Sílica 01',
    },
    preco_kg: 119.99,
  },
  {
    codigo: 'FIL-PET-001',
    nome: 'PETG Preto Resistente - PrintaLot 1.75mm',
    meta: {
      tipo_material: 'PETG',
      cor_nome: 'Preto Resistente',
      cor_hex: '#09090b',
      marca: 'PrintaLot',
      diametro: '1.75mm',
      temp_bico: '235-245°C',
      temp_mesa: '75°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 1,
      peso_aberto_g: 920,
      localizacao: 'Armário B1',
    },
    preco_kg: 99.99,
  },
  {
    codigo: 'FIL-PLA-005',
    nome: 'PLA Vermelho Carmim - Voolt3D 1.75mm',
    meta: {
      tipo_material: 'PLA',
      cor_nome: 'Vermelho Carmim',
      cor_hex: '#ef4444',
      marca: 'Voolt3D',
      diametro: '1.75mm',
      temp_bico: '200-220°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: 0,
      peso_aberto_g: 310,
      localizacao: 'Impressora 01',
    },
    preco_kg: 99.99,
  },
]

export default function FilamentosPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [filamentos, setFilamentos] = useState<FilamentoItem[]>([])
  const [movimentacoes, setMovimentacoes] = useState<any[]>([])

  // Visualização e filtros
  const [modoVisualizacao, setModoVisualizacao] = useState<'cards' | 'tabela' | 'historico'>('cards')
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [filtroStatus, setFiltroStatus] = useState('todos')

  // Modais
  const [modalFilamentoOpen, setModalFilamentoOpen] = useState(false)
  const [filamentoEditando, setFilamentoEditando] = useState<FilamentoItem | null>(null)

  const [modalConsumoOpen, setModalConsumoOpen] = useState(false)
  const [modalEntradaOpen, setModalEntradaOpen] = useState(false)
  const [modalPesagemOpen, setModalPesagemOpen] = useState(false)
  const [filamentoSelecionado, setFilamentoSelecionado] = useState<FilamentoItem | null>(null)

  // Parser de registro para FilamentoItem
  const parseFilamento = (m: any): FilamentoItem => {
    let meta: FilamentoMeta = {
      tipo_material: 'PLA',
      cor_nome: m.nome,
      cor_hex: '#18181b',
      marca: 'Voolt3D',
      diametro: '1.75mm',
      temp_bico: '200-220°C',
      temp_mesa: '60°C',
      peso_carretel_g: 1000,
      carreteis_fechados: Math.floor(Number(m.estoque_atual || 0)),
      peso_aberto_g: Math.round((Number(m.estoque_atual || 0) % 1) * 1000),
      localizacao: 'Armário A1',
    }

    if (m.descricao) {
      try {
        const parsed = JSON.parse(m.descricao)
        if (parsed && typeof parsed === 'object') {
          meta = { ...meta, ...parsed }
        }
      } catch {
        // não é json, mantém fallback
      }
    }

    const precoKg = Number(m.custo_medio || 99.99)
    const pesoFechadoG = (Number(meta.carreteis_fechados) || 0) * (Number(meta.peso_carretel_g) || 1000)
    const pesoAbertoG = Number(meta.peso_aberto_g) || 0
    const totalPesoG = pesoFechadoG + pesoAbertoG
    const totalPesoKg = totalPesoG / 1000
    const valorTotal = totalPesoKg * precoKg

    return {
      id: m.id,
      codigo: m.codigo,
      nome: m.nome,
      meta,
      preco_kg: precoKg,
      total_peso_g: totalPesoG,
      total_peso_kg: totalPesoKg,
      valor_total: valorTotal,
      estoque_minimo_g: Number(m.estoque_minimo || 0.5) * 1000,
      ativo: m.ativo !== false,
      updated_at: m.updated_at,
    }
  }

  // Carrega filamentos do banco de dados
  const fetchFilamentos = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('materiais')
        .select('*')
        .order('nome')

      if (error) throw error

      let lista = (data || []).map(parseFilamento)

      // Se não houver nenhum filamento no banco, inicializa com o kit inicial oficial da CLA MAKER LAB
      if (lista.length === 0) {
        for (const item of FILAMENTOS_PADRAO_INICIAIS) {
          const totalG = item.meta.carreteis_fechados * item.meta.peso_carretel_g + item.meta.peso_aberto_g
          await supabase.from('materiais').insert({
            codigo: item.codigo,
            nome: item.nome,
            descricao: JSON.stringify(item.meta),
            categoria: 'CONSUMIVEL',
            unidade: 'KG',
            custo_medio: item.preco_kg,
            preco_compra_ultimo: item.preco_kg,
            estoque_atual: totalG / 1000,
            estoque_minimo: 0.5,
            ativo: true,
          })
        }

        const { data: recarregado } = await supabase.from('materiais').select('*').order('nome')
        lista = (recarregado || []).map(parseFilamento)
      }

      setFilamentos(lista)

      // Carrega histórico de movimentações
      const { data: movs } = await supabase
        .from('estoque_movimentacoes')
        .select('*, material:materiais(nome, codigo)')
        .order('created_at', { ascending: false })
        .limit(30)

      setMovimentacoes(movs || [])
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao carregar estoque de filamentos',
        description: err.message,
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchFilamentos()
  }, [fetchFilamentos])

  // Excluir Filamento
  const handleExcluirFilamento = async (id: string, nome: string) => {
    const confirma = window.confirm(`Deseja realmente excluir o filamento "${nome}" do estoque?`)
    if (!confirma) return

    try {
      // Exclui movimentações vinculadas primeiro
      await supabase.from('estoque_movimentacoes').delete().eq('material_id', id)
      const { error } = await supabase.from('materiais').delete().eq('id', id)
      if (error) throw error

      toast({
        title: 'Filamento excluído 🗑️',
        description: `${nome} foi removido do estoque.`,
      })
      fetchFilamentos()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir filamento',
        description: err.message,
      })
    }
  }

  // Lista filtrada
  const filamentosFiltrados = useMemo(() => {
    return filamentos.filter((f) => {
      // Busca
      const matchBusca =
        !busca.trim() ||
        f.nome.toLowerCase().includes(busca.toLowerCase()) ||
        f.meta.cor_nome.toLowerCase().includes(busca.toLowerCase()) ||
        f.meta.marca.toLowerCase().includes(busca.toLowerCase()) ||
        f.codigo.toLowerCase().includes(busca.toLowerCase())

      // Tipo de Material
      const matchTipo =
        filtroTipo === 'todos' ||
        f.meta.tipo_material.toLowerCase() === filtroTipo.toLowerCase()

      // Status
      let matchStatus = true
      const isBaixo = f.total_peso_g <= f.estoque_minimo_g
      const isEsgotado = f.total_peso_g <= 0

      if (filtroStatus === 'baixo') matchStatus = isBaixo && !isEsgotado
      if (filtroStatus === 'esgotado') matchStatus = isEsgotado
      if (filtroStatus === 'disponivel') matchStatus = !isBaixo && !isEsgotado

      return matchBusca && matchTipo && matchStatus
    })
  }, [filamentos, busca, filtroTipo, filtroStatus])

  // KPIs
  const kpis = useMemo(() => {
    const totalG = filamentos.reduce((acc, f) => acc + f.total_peso_g, 0)
    const totalFechados = filamentos.reduce((acc, f) => acc + (f.meta.carreteis_fechados || 0), 0)
    const totalAbertosG = filamentos.reduce((acc, f) => acc + (f.meta.peso_aberto_g || 0), 0)
    const carretelAbertosCount = filamentos.filter((f) => (f.meta.peso_aberto_g || 0) > 0).length
    const valorTotal = filamentos.reduce((acc, f) => acc + f.valor_total, 0)
    const baixosCount = filamentos.filter((f) => f.total_peso_g <= f.estoque_minimo_g).length

    return {
      totalG,
      totalKg: totalG / 1000,
      totalFechados,
      totalAbertosG,
      carretelAbertosCount,
      valorTotal,
      baixosCount,
    }
  }, [filamentos])

  // Tipos únicos para o filtro
  const tiposDisponiveis = useMemo(() => {
    const set = new Set<string>()
    filamentos.forEach((f) => {
      if (f.meta.tipo_material) set.add(f.meta.tipo_material)
    })
    return Array.from(set).sort()
  }, [filamentos])

  return (
    <div className="space-y-6 pb-12">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400 shadow-sm border border-orange-200 dark:border-orange-800/40">
              <Disc className="w-6 h-6" />
            </div>
            Controle de Estoque de Filamentos 3D
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gestão de carretéis lacrados, bobinas em uso nas impressoras, cores e baixas de consumo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Alternância de Modo */}
          <div className="inline-flex rounded-lg border border-border p-1 bg-card shadow-sm">
            <button
              onClick={() => setModoVisualizacao('cards')}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5',
                modoVisualizacao === 'cards'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title="Visualização em Carretéis (Cards)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Carretéis
            </button>
            <button
              onClick={() => setModoVisualizacao('tabela')}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5',
                modoVisualizacao === 'tabela'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title="Visualização em Tabela Detalhada"
            >
              <TableIcon className="w-3.5 h-3.5" />
              Tabela
            </button>
            <button
              onClick={() => setModoVisualizacao('historico')}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5',
                modoVisualizacao === 'historico'
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title="Histórico de Consumos e Entradas"
            >
              <History className="w-3.5 h-3.5" />
              Histórico
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchFilamentos}
            className="h-9 gap-1.5"
            title="Atualizar dados"
          >
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            Atualizar
          </Button>

          <Button
            onClick={() => {
              setFilamentoEditando(null)
              setModalFilamentoOpen(true)
            }}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20 h-9"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Cadastrar Filamento
          </Button>
        </div>
      </div>

      {/* Cards de Métricas / KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total em Peso */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Estoque Total</CardTitle>
            <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <Disc className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {kpis.totalKg.toFixed(2)} kg
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {kpis.totalG.toLocaleString('pt-BR')} gramas disponíveis
            </p>
          </CardContent>
        </Card>

        {/* Carretéis Lacrados */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Carretéis Lacrados</CardTitle>
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Package className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {kpis.totalFechados} rolo(s)
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Novos e lacrados na embalagem
            </p>
          </CardContent>
        </Card>

        {/* Carretéis em Uso */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Em Uso / Abertos</CardTitle>
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {kpis.carretelAbertosCount} bobina(s)
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {kpis.totalAbertosG}g montados nas impressoras
            </p>
          </CardContent>
        </Card>

        {/* Valor em Estoque */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Valor Investido</CardTitle>
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {formatCurrency(kpis.valorTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Custo total do material físico
            </p>
          </CardContent>
        </Card>

        {/* Alerta de Reposição */}
        <Card className={cn('border-border', kpis.baixosCount > 0 && 'border-amber-400/50 bg-amber-50/10')}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Estoque Crítico</CardTitle>
            <div className="p-2 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={cn('text-2xl font-bold', kpis.baixosCount > 0 ? 'text-red-600' : 'text-foreground')}>
              {kpis.baixosCount} filamento(s)
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {kpis.baixosCount > 0 ? 'Abaixo do peso mínimo' : 'Estoque 100% abastecido'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Filtro por Tipo */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Polímero:</span>
                <select
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-xs font-semibold focus-visible:outline-none"
                >
                  <option value="todos">Todos os Polímeros</option>
                  {tiposDisponiveis.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Status */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Status:</span>
                <select
                  value={filtroStatus}
                  onChange={(e) => setFiltroStatus(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-xs font-semibold focus-visible:outline-none"
                >
                  <option value="todos">Todos os Status</option>
                  <option value="disponivel">✅ Disponível (Abastecido)</option>
                  <option value="baixo">⚠️ Estoque Baixo (&lt; Mínimo)</option>
                  <option value="esgotado">❌ Esgotado (0g)</option>
                </select>
              </div>
            </div>

            {/* Busca */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por cor, marca ou código..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CONTEÚDO PRINCIPAL: MODO CARRETÉIS (CARDS) */}
      {modoVisualizacao === 'cards' && (
        <div>
          {loading ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              Carregando estoque de filamentos...
            </div>
          ) : filamentosFiltrados.length === 0 ? (
            <div className="text-center py-16 border rounded-xl border-dashed">
              <Disc className="w-10 h-10 mx-auto mb-2 text-muted-foreground opacity-30" />
              <p className="text-sm font-semibold text-foreground">Nenhum filamento encontrado</p>
              <p className="text-xs text-muted-foreground mt-1">
                Tente ajustar os filtros ou cadastre um novo filamento para o seu laboratório.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filamentosFiltrados.map((fil) => {
                const pesoCheio = fil.meta.peso_carretel_g || 1000
                const abertoG = fil.meta.peso_aberto_g || 0
                const percentAberto = Math.min(100, Math.round((abertoG / pesoCheio) * 100))
                const isCritico = fil.total_peso_g <= fil.estoque_minimo_g

                return (
                  <Card
                    key={fil.id}
                    className={cn(
                      'overflow-hidden transition-all duration-200 hover:shadow-lg border-border flex flex-col justify-between group',
                      isCritico && 'border-amber-400/60 dark:border-amber-600/60'
                    )}
                  >
                    <div>
                      {/* Topo do Card com Cor e Badges */}
                      <div className="p-4 pb-3 flex items-start justify-between gap-3 border-b border-border/50 bg-muted/20">
                        <div className="flex items-center gap-3">
                          {/* Amostra Visual do Carretel */}
                          <div
                            className="w-12 h-12 rounded-full border-4 border-white/20 shadow-md flex items-center justify-center shrink-0 relative transition-transform group-hover:scale-105"
                            style={{ backgroundColor: fil.meta.cor_hex }}
                          >
                            <div className="w-4 h-4 rounded-full bg-background border-2 border-border/50" />
                          </div>

                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-orange-500 text-white tracking-wider">
                                {fil.meta.tipo_material}
                              </span>
                              <span className="text-xs font-mono text-muted-foreground">
                                {fil.codigo}
                              </span>
                            </div>
                            <h3 className="font-bold text-foreground text-sm leading-tight mt-1">
                              {fil.meta.cor_nome}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              {fil.meta.marca} • {fil.meta.diametro}
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div>
                          {isCritico ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                              <AlertTriangle className="w-3 h-3" />
                              Estoque Baixo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              Ok
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Dados do Carretel e Nível de Filamento */}
                      <div className="p-4 space-y-4">
                        {/* Barra de Progresso do Carretel Aberto */}
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-orange-500" />
                              Carretel em Uso:
                            </span>
                            <span className="font-bold text-foreground">
                              {abertoG}g / {pesoCheio}g ({percentAberto}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden p-0.5 border border-border">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${percentAberto}%`,
                                backgroundColor: fil.meta.cor_hex === '#f8fafc' ? '#f97316' : fil.meta.cor_hex,
                              }}
                            />
                          </div>
                        </div>

                        {/* Saldos: Fechados e Total */}
                        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-muted/40 border border-border text-xs">
                          <div>
                            <span className="text-muted-foreground block text-[11px]">Rolos Lacrados:</span>
                            <span className="font-bold text-foreground text-sm flex items-center gap-1">
                              <Package className="w-3.5 h-3.5 text-blue-500" />
                              {fil.meta.carreteis_fechados || 0} fechado(s)
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-muted-foreground block text-[11px]">Saldo Total:</span>
                            <span className="font-black text-orange-600 dark:text-orange-400 text-sm">
                              {fil.total_peso_g >= 1000 ? `${fil.total_peso_kg.toFixed(2)} kg` : `${fil.total_peso_g} g`}
                            </span>
                          </div>
                        </div>

                        {/* Detalhes Técnicos e Localização */}
                        <div className="space-y-1 text-xs text-muted-foreground">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Bico / Mesa:
                            </span>
                            <span className="font-medium text-foreground">
                              {fil.meta.temp_bico} / {fil.meta.temp_mesa}
                            </span>
                          </div>
                          {fil.meta.localizacao && (
                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-orange-500" /> Local:
                              </span>
                              <span className="font-medium text-foreground truncate max-w-[150px]">
                                {fil.meta.localizacao}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-border/40">
                            <span>Custo / Valor Total:</span>
                            <span className="font-bold text-foreground">
                              {formatCurrency(fil.preco_kg)}/kg • {formatCurrency(fil.valor_total)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Ações Rápidas do Card */}
                    <div className="p-3 bg-muted/20 border-t border-border flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 flex-1">
                        {/* Baixar Consumo */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setFilamentoSelecionado(fil)
                            setModalConsumoOpen(true)
                          }}
                          className="h-8 text-xs font-semibold text-orange-600 border-orange-200 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400 flex-1"
                          title="Dar baixa de consumo de impressão em gramas"
                        >
                          <ArrowDownRight className="w-3.5 h-3.5 mr-1" />
                          Baixar (g)
                        </Button>

                        {/* Entrada (+) */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setFilamentoSelecionado(fil)
                            setModalEntradaOpen(true)
                          }}
                          className="h-8 text-xs font-semibold text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400"
                          title="Adicionar carretéis novos comprados"
                        >
                          <Plus className="w-3.5 h-3.5 mr-0.5" />
                          Rolo
                        </Button>

                        {/* Pesar */}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setFilamentoSelecionado(fil)
                            setModalPesagemOpen(true)
                          }}
                          className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
                          title="Ajustar peso na balança"
                        >
                          <Scale className="w-3.5 h-3.5" />
                        </Button>
                      </div>

                      {/* Editar / Excluir */}
                      <div className="flex items-center gap-0.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setFilamentoEditando(fil)
                            setModalFilamentoOpen(true)
                          }}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                          title="Editar filamento"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleExcluirFilamento(fil.id, fil.nome)}
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-red-600"
                          title="Excluir filamento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* MODO TABELA DETALHADA */}
      {modoVisualizacao === 'tabela' && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs">
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Filamento / Cor</th>
                  <th className="text-left px-3 py-3 font-semibold text-muted-foreground">Polímero / Marca</th>
                  <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Lacrados</th>
                  <th className="text-right px-3 py-3 font-semibold text-muted-foreground">Em Uso (g)</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Estoque Total</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Custo (R$/kg)</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Valor Total</th>
                  <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Ações Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filamentosFiltrados.map((fil) => {
                  const isCritico = fil.total_peso_g <= fil.estoque_minimo_g

                  return (
                    <tr key={fil.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-5 h-5 rounded-full border border-border shrink-0 shadow-sm"
                            style={{ backgroundColor: fil.meta.cor_hex }}
                          />
                          <div>
                            <p className="font-semibold text-foreground text-sm">{fil.meta.cor_nome}</p>
                            <span className="text-[10px] font-mono text-muted-foreground">{fil.codigo}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs">
                        <span className="font-medium text-foreground">{fil.meta.tipo_material}</span>
                        <span className="text-muted-foreground block">{fil.meta.marca}</span>
                      </td>

                      <td className="px-3 py-3 text-center font-bold text-foreground">
                        {fil.meta.carreteis_fechados || 0} rolo(s)
                      </td>

                      <td className="px-3 py-3 text-right font-medium text-orange-600 dark:text-orange-400">
                        {fil.meta.peso_aberto_g} g
                      </td>

                      <td className="px-4 py-3 text-right font-bold text-foreground">
                        {fil.total_peso_g >= 1000 ? `${fil.total_peso_kg.toFixed(2)} kg` : `${fil.total_peso_g} g`}
                      </td>

                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                        {formatCurrency(fil.preco_kg)}
                      </td>

                      <td className="px-4 py-3 text-right font-bold text-foreground text-xs">
                        {formatCurrency(fil.valor_total)}
                      </td>

                      <td className="px-3 py-3 text-center">
                        {isCritico ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Baixo
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Ok
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setFilamentoSelecionado(fil)
                              setModalConsumoOpen(true)
                            }}
                            className="h-7 text-xs text-orange-600 px-2"
                            title="Baixar Consumo"
                          >
                            <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" /> Baixar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setFilamentoSelecionado(fil)
                              setModalEntradaOpen(true)
                            }}
                            className="h-7 text-xs text-emerald-600 px-2"
                            title="Entrada de Rolos"
                          >
                            <Plus className="w-3.5 h-3.5 mr-0.5" /> Rolo
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setFilamentoEditando(fil)
                              setModalFilamentoOpen(true)
                            }}
                            className="h-7 w-7 p-0"
                            title="Editar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleExcluirFilamento(fil.id, fil.nome)}
                            className="h-7 w-7 p-0 text-red-500 hover:text-red-700"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* MODO HISTÓRICO DE CONSUMO E ENTRADAS */}
      {modoVisualizacao === 'historico' && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="text-sm font-bold flex items-center justify-between">
              <span>Histórico Recente de Consumos e Entradas</span>
              <span className="text-xs font-normal text-muted-foreground">
                Últimas 30 movimentações registradas
              </span>
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  <th className="text-left p-3">Data / Hora</th>
                  <th className="text-left p-3">Filamento</th>
                  <th className="text-center p-3">Tipo</th>
                  <th className="text-right p-3">Quantidade</th>
                  <th className="text-left p-3">Motivo / Peça</th>
                  <th className="text-right p-3">Saldo Posterior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movimentacoes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                      Nenhuma movimentação registrada até o momento.
                    </td>
                  </tr>
                ) : (
                  movimentacoes.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30">
                      <td className="p-3 text-muted-foreground">
                        {formatDateTime(m.created_at)}
                      </td>
                      <td className="p-3 font-semibold text-foreground">
                        {m.material?.nome || 'Filamento'}
                      </td>
                      <td className="p-3 text-center">
                        <span className={cn(
                          'px-2 py-0.5 rounded-full text-[10px] font-bold',
                          m.tipo === 'CONSUMO' && 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
                          m.tipo === 'ENTRADA' && 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                          m.tipo === 'AJUSTE' && 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        )}>
                          {m.tipo}
                        </span>
                      </td>
                      <td className="p-3 text-right font-bold text-foreground">
                        {m.tipo === 'CONSUMO' ? '-' : '+'}{(Number(m.quantidade) * 1000).toFixed(0)} g
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {m.motivo || '—'}
                      </td>
                      <td className="p-3 text-right font-mono text-muted-foreground">
                        {(Number(m.saldo_posterior) * 1000).toFixed(0)} g ({Number(m.saldo_posterior).toFixed(2)} kg)
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modais de Ação */}
      <FilamentoModal
        open={modalFilamentoOpen}
        onClose={() => {
          setModalFilamentoOpen(false)
          setFilamentoEditando(null)
        }}
        filamento={filamentoEditando}
        onSaved={fetchFilamentos}
      />

      <ConsumoModal
        open={modalConsumoOpen}
        onClose={() => {
          setModalConsumoOpen(false)
          setFilamentoSelecionado(null)
        }}
        filamento={filamentoSelecionado}
        onSuccess={fetchFilamentos}
      />

      <EntradaModal
        open={modalEntradaOpen}
        onClose={() => {
          setModalEntradaOpen(false)
          setFilamentoSelecionado(null)
        }}
        filamento={filamentoSelecionado}
        onSuccess={fetchFilamentos}
      />

      <PesagemModal
        open={modalPesagemOpen}
        onClose={() => {
          setModalPesagemOpen(false)
          setFilamentoSelecionado(null)
        }}
        filamento={filamentoSelecionado}
        onSuccess={fetchFilamentos}
      />
    </div>
  )
}
