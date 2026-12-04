import { useState, useMemo } from 'react'
import {
  Calculator, Sparkles, Save, Sliders, RefreshCw, Search,
  ChevronLeft, ChevronRight, ArrowUpRight
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import itensBaseJson from '@/data/precificacao_produtos.json'

export interface ItemPrecificado {
  id?: string
  nome: string
  categoria: string
  custoKg: number
  pesoGr: number
  horas: number
  valorGastoFilamento: number
  consumoKwhHora: number
  custoEnergia: number
  amortizacao: number
  embalagem: number
  custoProduto: number
  custoTotalPerda: number
  precoFisico: number
  precoShopee: number
  precoML: number
  lucroFisico: number
  lucroShopee: number
  lucroML: number
  salvoNoBanco?: boolean
}

const PAGE_SIZE = 15

export default function PrecificacaoPage() {
  const { toast } = useToast()

  // ─── 1. Entradas do Usuário (Setas azuis da foto da planilha) ─────────────
  const [nomeProduto, setNomeProduto] = useState('')
  const [categoria, setCategoria] = useState('Geek / Colecionáveis')
  const [custoFilamentoKg, setCustoFilamentoKg] = useState<number>(99.99) // Seta 1: Valor do Filamento
  const [pesoGramas, setPesoGramas] = useState<number>(125)               // Seta 2: Peso gasto Produção
  const [horasGastas, setHorasGastas] = useState<number>(4.30)           // Seta 3: Quantidade de Horas gastas

  // ─── 2. Parâmetros da Máquina & Operação (Bambu Lab A1) ───────────────────
  const [mostrarParametros, setMostrarParametros] = useState(false)
  const [potenciaWatts, setPotenciaWatts] = useState<number>(350)
  const [tarifaKwh, setTarifaKwh] = useState<number>(1.21)
  const [custoEmbalagem, setCustoEmbalagem] = useState<number>(2.33)
  const [amortizacaoFixa, setAmortizacaoFixa] = useState<number>(1.16)   // Célula fixa R$ 1,16 da planilha oficial PRECI2025
  const [modoAmortizacao, setModoAmortizacao] = useState<'fixa' | 'horas'>('fixa')
  const [margemPerda, setMargemPerda] = useState<number>(21.86)           // 21.86% na planilha
  const [markupFisico, setMarkupFisico] = useState<number>(2.0)           // 2.0x no Balcão
  const [markupMarketplace, setMarkupMarketplace] = useState<number>(1.2) // 1.2x no ML/Shopee
  const [taxaShopeePct, setTaxaShopeePct] = useState<number>(20)          // 20% Shopee
  const [taxaShopeeFixa, setTaxaShopeeFixa] = useState<number>(4.00)      // R$ 4,00
  const [taxaMLPct, setTaxaMLPct] = useState<number>(14)                  // 14% Mercado Livre
  const [taxaMLFixa, setTaxaMLFixa] = useState<number>(4.00)              // R$ 4,00

  // ─── 3. Lista de 137 Peças da Planilha Oficial ────────────────────────────
  const [historico, setHistorico] = useState<ItemPrecificado[]>(itensBaseJson as ItemPrecificado[])
  const [busca, setBusca] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState('')
  const [pagina, setPagina] = useState(0)
  const [salvando, setSalvando] = useState(false)

  // ─── Fórmulas Matemáticas Exatas da Planilha da CLA MAKER LAB ─────────────
  // F11: Valor Gasto Filamento = (Peso / 1000) * Custo_kg
  const valorGastoFilamento = (Number(pesoGramas || 0) / 1000) * Number(custoFilamentoKg || 0)

  // G11: Consumo kWh = (Potencia / 1000) * Tarifa = (350 / 1000) * 1.21 = 0.4235 R$/hora
  const consumoKwhHora = (Number(potenciaWatts) / 1000) * Number(tarifaKwh)

  // Custo de Energia = Horas * Consumo_kWh
  const custoEnergia = Number(horasGastas || 0) * consumoKwhHora

  // Amortização da Bambu Lab A1:
  // Na planilha oficial, o valor travado no cálculo é R$ 1,16 por peça (célula AB3).
  // Caso prefira calcular dinamicamente por hora: Horas * (5400 / 20000 = 0.27)
  const amortizacao = modoAmortizacao === 'fixa'
    ? Number(amortizacaoFixa || 1.16)
    : Number(horasGastas || 0) * (5400 / 20000)

  // I11: Custo do Produto = Custo Energia + Filamento + Amortização + Embalagem
  const custoProduto = custoEnergia + valorGastoFilamento + amortizacao + Number(custoEmbalagem || 0)

  // J11: Custo Total + Perda = Custo Produto * (1 + 21.86%)
  const custoTotalPerda = custoProduto * (1 + Number(margemPerda) / 100)

  // O11: Venda no Físico = Custo Total com Perda * Markup Físico (2.0)
  const precoFisico = custoTotalPerda * Number(markupFisico)
  const lucroFisico = precoFisico - custoTotalPerda
  const margemFisicoPct = precoFisico > 0 ? (lucroFisico / precoFisico) * 100 : 0

  // K11: Valor Shopee = ((Custo Total com Perda * Markup) / (1 - Taxa%)) + TaxaFixa
  const fatorShopeeLiq = 1 - Number(taxaShopeePct) / 100
  const precoShopee = ((custoTotalPerda * Number(markupMarketplace)) / (fatorShopeeLiq > 0 ? fatorShopeeLiq : 1)) + Number(taxaShopeeFixa)
  // Q11: Lucro Shopee = (Preco - Taxa% - TaxaFixa) - Custo Total com Perda
  const lucroShopee = (precoShopee * fatorShopeeLiq - Number(taxaShopeeFixa)) - custoTotalPerda

  // L11: Valor Mercado Livre = ((Custo Total com Perda * Markup) / (1 - Taxa%)) + TaxaFixa
  const fatorMLLiq = 1 - Number(taxaMLPct) / 100
  const precoML = ((custoTotalPerda * Number(markupMarketplace)) / (fatorMLLiq > 0 ? fatorMLLiq : 1)) + Number(taxaMLFixa)
  const lucroML = (precoML * fatorMLLiq - Number(taxaMLFixa)) - custoTotalPerda

  // Carregar peça da tabela no formulário
  const handleCarregarItem = (it: ItemPrecificado) => {
    setNomeProduto(it.nome)
    setCategoria(it.categoria)
    setCustoFilamentoKg(it.custoKg)
    setPesoGramas(it.pesoGr)
    setHorasGastas(it.horas)
    if (it.embalagem !== undefined) setCustoEmbalagem(it.embalagem)
    if (it.amortizacao !== undefined) setAmortizacaoFixa(it.amortizacao)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Salvar no Catálogo de Produtos do Supabase
  const handleSalvarNoCatalogo = async () => {
    if (!nomeProduto.trim()) {
      toast({
        variant: 'destructive',
        title: 'Nome obrigatório',
        description: 'Digite o nome do produto antes de salvar no catálogo.',
      })
      return
    }

    setSalvando(true)
    try {
      // 1. Gera código sequencial
      const { data: todosProds } = await supabase.from('produtos').select('codigo')
      let maxNum = 150
      todosProds?.forEach((p) => {
        const m = p.codigo?.match(/\d+/)
        if (m) {
          const num = parseInt(m[0], 10)
          if (num > maxNum) maxNum = num
        }
      })
      const novoCodigo = `PRD-${String(maxNum + 1).padStart(5, '0')}`

      // 2. Insere na tabela produtos
      const { error: errCriar } = await supabase
        .from('produtos')
        .insert({
          codigo: novoCodigo,
          nome: nomeProduto.trim(),
          categoria: categoria,
          unidade: 'UN',
          preco_custo: custoTotalPerda.toFixed(4),
          preco_venda: precoFisico.toFixed(4),
          descricao: `Peso: ${pesoGramas}g | Impressão: ${horasGastas}h | Shopee: ${formatCurrency(precoShopee)} | ML: ${formatCurrency(precoML)} | Custo com Perda 21.86%`,
          ativo: true,
        })
        .select()
        .single()

      if (errCriar) {
        throw new Error(errCriar.message)
      }

      // 3. Adiciona na tabela local da página
      const novoItem: ItemPrecificado = {
        nome: nomeProduto.trim(),
        categoria,
        custoKg: custoFilamentoKg,
        pesoGr: pesoGramas,
        horas: horasGastas,
        valorGastoFilamento,
        consumoKwhHora,
        custoEnergia,
        amortizacao,
        embalagem: custoEmbalagem,
        custoProduto,
        custoTotalPerda,
        precoFisico,
        precoShopee,
        precoML,
        lucroFisico,
        lucroShopee,
        lucroML,
        salvoNoBanco: true,
      }

      setHistorico([novoItem, ...historico])

      toast({
        title: 'Produto Salvo com Sucesso! 🎉',
        description: `${nomeProduto} adicionado ao catálogo (${novoCodigo}) no valor de ${formatCurrency(precoFisico)}.`,
      })

      setNomeProduto('')
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar produto',
        description: err.message,
      })
    } finally {
      setSalvando(false)
    }
  }

  // Filtragem da tabela
  const itensFiltrados = useMemo(() => {
    return historico.filter((it) => {
      const matchBusca = busca.trim() === '' || it.nome.toLowerCase().includes(busca.toLowerCase().trim())
      const matchCat = categoriaFiltro === '' || it.categoria === categoriaFiltro
      return matchBusca && matchCat
    })
  }, [historico, busca, categoriaFiltro])

  const totalPaginas = Math.ceil(itensFiltrados.length / PAGE_SIZE)
  const itensExibidos = useMemo(() => {
    const inicio = pagina * PAGE_SIZE
    return itensFiltrados.slice(inicio, inicio + PAGE_SIZE)
  }, [itensFiltrados, pagina])

  return (
    <div className="space-y-6">
      {/* Header Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-500/20">
              <Calculator className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Precificação & Calculadora 3D</h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Fórmula oficial da sua planilha da CLA MAKER LAB ({historico.length} peças cadastradas)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMostrarParametros(!mostrarParametros)}
            className="text-xs"
          >
            <Sliders className="w-3.5 h-3.5 mr-1.5" />
            {mostrarParametros ? 'Ocultar Parâmetros' : 'Ver Parâmetros da Máquina'}
          </Button>
        </div>
      </div>

      {/* Painel Retrátil de Parâmetros da Máquina / Operação */}
      {mostrarParametros && (
        <Card className="border-orange-200 dark:border-orange-900 bg-orange-50/30 dark:bg-orange-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-orange-950 dark:text-orange-300">
              <Sliders className="w-4 h-4 text-orange-500" /> Parâmetros de Custo Fixo e Taxas (Base da Planilha PRECI2025)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <Label className="text-[11px] text-muted-foreground">Potência Impressora</Label>
                <Input
                  type="number"
                  value={potenciaWatts}
                  onChange={(e) => setPotenciaWatts(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground">350W (Bambu A1)</span>
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Tarifa Luz (R$/kWh)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={tarifaKwh}
                  onChange={(e) => setTarifaKwh(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground">R$ 1,21 / kWh</span>
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Amortização da Máquina</Label>
                <select
                  value={modoAmortizacao}
                  onChange={(e) => setModoAmortizacao(e.target.value as any)}
                  className="h-8 text-xs bg-background rounded-md border border-input px-2 w-full"
                >
                  <option value="fixa">Fixa Planilha (R$ 1,16)</option>
                  <option value="horas">Por Horas (R$ 0,27/h)</option>
                </select>
                <span className="text-[10px] text-muted-foreground">
                  {modoAmortizacao === 'fixa' ? 'Fixo R$ 1,16/unidade' : '5.400 / 20.000h'}
                </span>
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Refugo / Perda (%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={margemPerda}
                  onChange={(e) => setMargemPerda(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground">21.86% da planilha</span>
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Taxa Shopee (%)</Label>
                <Input
                  type="number"
                  value={taxaShopeePct}
                  onChange={(e) => setTaxaShopeePct(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground">20% + R$ 4 fixo</span>
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Taxa Mercado Livre (%)</Label>
                <Input
                  type="number"
                  value={taxaMLPct}
                  onChange={(e) => setTaxaMLPct(Number(e.target.value))}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground">14% + R$ 4 fixo</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Formulário Interativo de Precificação Rápida */}
      <Card className="border-2 border-orange-500/30 shadow-md">
        <CardHeader className="pb-3 border-b border-border bg-muted/20">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-500" />
              Precificar Nova Peça Produzida
            </CardTitle>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 font-bold border border-orange-200 dark:border-orange-800">
              Cálculo Instantâneo
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Nome do Produto */}
            <div className="md:col-span-3 space-y-1">
              <Label htmlFor="nomeProd" className="text-xs font-semibold">
                Nome do Produto *
              </Label>
              <Input
                id="nomeProd"
                placeholder="Ex: Borboleta Personalizada com Nome"
                value={nomeProduto}
                onChange={(e) => setNomeProduto(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            {/* Categoria */}
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="categoriaProd" className="text-xs font-semibold">
                Categoria
              </Label>
              <select
                id="categoriaProd"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="Geek / Colecionáveis">Geek / Colecionáveis</option>
                <option value="Arte Sacra & Religiosa">Arte Sacra & Religiosa</option>
                <option value="Futebol & Esportes">Futebol & Esportes</option>
                <option value="Chaveiros & Brindes">Chaveiros & Brindes</option>
                <option value="Natal & Festas">Natal & Festas</option>
                <option value="Casa & Decoração">Casa & Decoração</option>
                <option value="Suportes & Organizadores">Suportes & Organizadores</option>
                <option value="Geral">Geral</option>
              </select>
            </div>

            {/* Seta 1: Valor do Filamento (R$/kg) */}
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="custoFilamento" className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Valor Filamento (R$/kg)
              </Label>
              <Input
                id="custoFilamento"
                type="number"
                step="0.01"
                value={custoFilamentoKg}
                onChange={(e) => setCustoFilamentoKg(Number(e.target.value))}
                className="h-9 text-xs border-blue-300 dark:border-blue-700 font-semibold"
              />
            </div>

            {/* Seta 2: Peso Gasto Produção (g) */}
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="pesoGramas" className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Peso Gasto (g) *
              </Label>
              <Input
                id="pesoGramas"
                type="number"
                step="any"
                min="0.1"
                value={pesoGramas}
                onChange={(e) => setPesoGramas(Number(e.target.value))}
                className="h-9 text-xs border-blue-300 dark:border-blue-700 font-semibold"
              />
            </div>

            {/* Seta 3: Quantidade de Horas gastas */}
            <div className="md:col-span-1.5 space-y-1">
              <Label htmlFor="horasGastas" className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Horas Gastas *
              </Label>
              <Input
                id="horasGastas"
                type="number"
                step="0.01"
                min="0.01"
                value={horasGastas}
                onChange={(e) => setHorasGastas(Number(e.target.value))}
                className="h-9 text-xs border-blue-300 dark:border-blue-700 font-semibold"
              />
            </div>

            {/* Custo Embalagem (R$) */}
            <div className="md:col-span-1.5 space-y-1">
              <Label htmlFor="custoEmbalagem" className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                Embalagem (R$)
              </Label>
              <Input
                id="custoEmbalagem"
                type="number"
                step="0.01"
                min="0"
                value={custoEmbalagem}
                onChange={(e) => setCustoEmbalagem(Number(e.target.value))}
                className="h-9 text-xs border-purple-300 dark:border-purple-700 font-semibold"
              />
            </div>
          </div>

          {/* 3 CARDS DE PREÇO FINAL SUGERIDO */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
            {/* Card Custo Base de Fabricação */}
            <div className="p-4 rounded-xl bg-muted/60 border border-border flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  Custo de Fabricação
                </span>
                <div className="text-xl font-bold text-foreground mt-1">
                  {formatCurrency(custoTotalPerda)}
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground mt-2 space-y-0.5 border-t border-border/60 pt-2">
                <div className="flex justify-between">
                  <span>Filamento:</span>
                  <span>{formatCurrency(valorGastoFilamento)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Energia (350W):</span>
                  <span>{formatCurrency(custoEnergia)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amortização Máq:</span>
                  <span>{formatCurrency(amortizacao)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Embalagem:</span>
                  <span>{formatCurrency(custoEmbalagem)}</span>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Perda/Refugo ({margemPerda}%):</span>
                  <span>+{formatCurrency(custoTotalPerda - custoProduto)}</span>
                </div>
              </div>
            </div>

            {/* Card 1: Balcão / Loja Física (Markup 2.0x) */}
            <div className="p-4 rounded-xl bg-orange-50/60 dark:bg-orange-950/30 border-2 border-orange-500 flex flex-col justify-between relative shadow-sm">
              <div className="absolute top-3 right-3">
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-orange-500 text-white shadow-sm">
                  Balcão 2.0x
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold text-orange-700 dark:text-orange-300 uppercase tracking-wider block">
                  🏪 Venda Balcão / Físico
                </span>
                <div className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-1">
                  {formatCurrency(precoFisico)}
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-3 space-y-1 border-t border-orange-200 dark:border-orange-800/60 pt-2">
                <div className="flex justify-between">
                  <span>Lucro Líquido:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">+{formatCurrency(lucroFisico)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Margem Bruta:</span>
                  <span className="font-semibold text-foreground">{formatNumber(margemFisicoPct, 1)}%</span>
                </div>
              </div>
            </div>

            {/* Card 2: Shopee */}
            <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-400 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-orange-700 dark:text-orange-300 uppercase tracking-wider block">
                  🟠 Preço Shopee
                </span>
                <span className="text-[10px] font-medium text-orange-600 dark:text-orange-400">
                  Taxa 20% + R$ 4
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-300 mt-1">
                  {formatCurrency(precoShopee)}
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-3 space-y-1 border-t border-orange-200 dark:border-orange-800/60 pt-2">
                <div className="flex justify-between">
                  <span>Lucro Shopee:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">+{formatCurrency(lucroShopee)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Repasse Líquido:</span>
                  <span>{formatCurrency(precoShopee * 0.8 - 4)}</span>
                </div>
              </div>
            </div>

            {/* Card 3: Mercado Livre */}
            <div className="p-4 rounded-xl bg-yellow-50 dark:bg-yellow-950/40 border border-yellow-500 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-yellow-800 dark:text-yellow-300 uppercase tracking-wider block">
                  🟡 Mercado Livre
                </span>
                <span className="text-[10px] font-medium text-yellow-700 dark:text-yellow-400">
                  Clássico 14% + R$ 4
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-300 mt-1">
                  {formatCurrency(precoML)}
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-3 space-y-1 border-t border-yellow-200 dark:border-yellow-800/60 pt-2">
                <div className="flex justify-between">
                  <span>Lucro ML:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">+{formatCurrency(lucroML)}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span>Repasse Líquido:</span>
                  <span>{formatCurrency(precoML * 0.86 - 4)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Botão de Gravação Direta no Catálogo */}
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSalvarNoCatalogo}
              disabled={salvando}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm h-10 px-5 shadow-md shadow-orange-500/20"
            >
              {salvando ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Gravando no Catálogo...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" /> Salvar e Cadastrar no Catálogo de Produtos
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* TABELA DE PRECIFICAÇÃO COMPLETA (IGUAL À PLANILHA DA FOTO) */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-border">
          <div>
            <CardTitle className="text-base font-bold">Peças Precificadas (Planilha Oficial CLA MAKER LAB)</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tabela oficial com os custos de filamento, energia, refugo, Balcão, Shopee e Mercado Livre
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-48 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Filtrar peça..."
                value={busca}
                onChange={(e) => { setBusca(e.target.value); setPagina(0) }}
                className="h-8 pl-8 text-xs"
              />
            </div>
            <select
              value={categoriaFiltro}
              onChange={(e) => { setCategoriaFiltro(e.target.value); setPagina(0) }}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="">Todas Categorias</option>
              <option value="Geek / Colecionáveis">Geek / Colecionáveis</option>
              <option value="Arte Sacra & Religiosa">Arte Sacra & Religiosa</option>
              <option value="Futebol & Esportes">Futebol & Esportes</option>
              <option value="Chaveiros & Brindes">Chaveiros & Brindes</option>
              <option value="Natal & Festas">Natal & Festas</option>
              <option value="Casa & Decoração">Casa & Decoração</option>
              <option value="Suportes & Organizadores">Suportes & Organizadores</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/70 text-muted-foreground font-semibold border-b border-border">
                <tr>
                  <th className="text-left px-3 py-2.5">Nome do Produto</th>
                  <th className="text-right px-2 py-2.5">Custo/kg</th>
                  <th className="text-right px-2 py-2.5 text-blue-600">Peso (g)</th>
                  <th className="text-right px-2 py-2.5">Filamento</th>
                  <th className="text-right px-2 py-2.5 text-blue-600">Horas</th>
                  <th className="text-right px-2 py-2.5">Custo Base</th>
                  <th className="text-right px-2 py-2.5 font-bold">Custo + Perda</th>
                  <th className="text-right px-3 py-2.5 font-bold text-orange-600 dark:text-orange-400 bg-orange-50/50 dark:bg-orange-950/30">
                    Venda Balcão
                  </th>
                  <th className="text-right px-2 py-2.5 text-orange-600">Valor Shopee</th>
                  <th className="text-right px-2 py-2.5 text-yellow-600">Valor ML</th>
                  <th className="text-right px-2 py-2.5 text-emerald-600 font-semibold">Lucro Físico</th>
                  <th className="text-right px-2 py-2.5 text-emerald-600">Lucro Shopee</th>
                  <th className="text-center px-2 py-2.5">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {itensExibidos.map((item, idx) => (
                  <tr key={idx} className="hover:bg-muted/40 transition-colors">
                    <td className="px-3 py-2.5 font-medium text-foreground">
                      <div>{item.nome}</div>
                      <span className="text-[10px] text-muted-foreground">{item.categoria}</span>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-muted-foreground">
                      {formatCurrency(item.custoKg)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-semibold text-blue-600">
                      {item.pesoGr}g
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-muted-foreground">
                      {formatCurrency(item.valorGastoFilamento)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-semibold text-blue-600">
                      {item.horas}h
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-muted-foreground">
                      {formatCurrency(item.custoProduto)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-foreground">
                      {formatCurrency(item.custoTotalPerda)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-extrabold text-orange-600 dark:text-orange-400 bg-orange-50/50 dark:bg-orange-950/30">
                      {formatCurrency(item.precoFisico)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-medium text-orange-600">
                      {formatCurrency(item.precoShopee)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-medium text-yellow-600">
                      {formatCurrency(item.precoML)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-emerald-600">
                      +{formatCurrency(item.lucroFisico)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-emerald-600">
                      +{formatCurrency(item.lucroShopee)}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCarregarItem(item)}
                        className="h-7 px-2 text-[11px] text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                        title="Carregar no calculador"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 mr-1" /> Usar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginação da Tabela */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-xs text-muted-foreground">
              Mostrando {pagina * PAGE_SIZE + 1}–{Math.min((pagina + 1) * PAGE_SIZE, itensFiltrados.length)} de {itensFiltrados.length} peças precificadas
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
                className="h-7 px-2 text-xs"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Anterior
              </Button>
              <span className="text-xs font-medium px-2">
                {pagina + 1} / {Math.max(1, totalPaginas)}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagina >= totalPaginas - 1}
                onClick={() => setPagina((p) => p + 1)}
                className="h-7 px-2 text-xs"
              >
                Próxima <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
