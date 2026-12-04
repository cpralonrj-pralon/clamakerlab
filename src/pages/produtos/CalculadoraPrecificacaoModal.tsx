import { useState } from 'react'
import { Calculator, Sparkles, Check, ArrowRight, DollarSign } from 'lucide-react'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface CalculadoraPrecificacaoModalProps {
  open: boolean
  onClose: () => void
  onAplicarAoProduto?: (dados: {
    nome: string
    preco_custo: string
    preco_venda: string
    descricao: string
  }) => void
}

export function CalculadoraPrecificacaoModal({
  open,
  onClose,
  onAplicarAoProduto,
}: CalculadoraPrecificacaoModalProps) {
  // Parâmetros da planilha real da CLA MAKER LAB
  const [nomePeca, setNomePeca] = useState('')
  const [custoFilamentoKg, setCustoFilamentoKg] = useState<number>(99.99) // R$/kg
  const [pesoGramas, setPesoGramas] = useState<number>(100) // gramas
  const [horasImpressao, setHorasImpressao] = useState<number>(4.0) // horas

  // Parâmetros fixos e operacionais (base oficial da planilha: Bambu Lab A1)
  const [potenciaWatts, setPotenciaWatts] = useState<number>(350) // W
  const [custoKwh, setCustoKwh] = useState<number>(1.21) // R$/kWh
  const [custoEmbalagem, setCustoEmbalagem] = useState<number>(2.33) // R$
  const [taxaFalha, setTaxaFalha] = useState<number>(21.86) // 21.86% de perda/refugo
  const [markupFisico, setMarkupFisico] = useState<number>(2.0) // 2.0x
  const [markupMarketplace, setMarkupMarketplace] = useState<number>(1.2) // 1.2x

  if (!open) return null

  // 1. Custo Matéria-Prima: (peso / 1000) * custoKg
  const custoMateriaPrima = (pesoGramas / 1000) * custoFilamentoKg

  // 2. Custo Energia: (350W / 1000) * horas * 1.21 = horas * 0.4235
  const consumoKwhHora = (potenciaWatts / 1000) * custoKwh
  const custoEnergia = horasImpressao * consumoKwhHora

  // 3. Amortização da Máquina: R$ 5.400 / 20.000h = R$ 0,27/h
  const amortizacao = horasImpressao * 0.27

  // 4. Custo Base Direto
  const custoBaseDireto = custoMateriaPrima + custoEnergia + amortizacao + custoEmbalagem

  // 5. Custo Total com Perda (21.86% de falhas)
  const custoTotalFabricacao = custoBaseDireto * (1 + taxaFalha / 100)

  // 6. Preços de Venda por Canal
  // Balcão / Físico: CustoTotalComPerda * 2.0
  const precoBalcao = custoTotalFabricacao * markupFisico
  const lucroBalcao = precoBalcao - custoTotalFabricacao
  const margemBalcao = precoBalcao > 0 ? (lucroBalcao / precoBalcao) * 100 : 0

  // Shopee: ((CustoTotalComPerda * 1.2) / 0.8) + R$ 4,00
  const taxaShopeePercent = 0.20
  const taxaShopeeFixa = 4.00
  const precoShopee = ((custoTotalFabricacao * markupMarketplace) / (1 - taxaShopeePercent)) + taxaShopeeFixa
  const lucroShopee = (precoShopee * (1 - taxaShopeePercent) - taxaShopeeFixa) - custoTotalFabricacao

  // Mercado Livre Clássico: ((CustoTotalComPerda * 1.2) / 0.86) + R$ 4,00
  const taxaMLPercent = 0.14
  const taxaMLFixa = 4.00
  const precoML = ((custoTotalFabricacao * markupMarketplace) / (1 - taxaMLPercent)) + taxaMLFixa
  const lucroML = (precoML * (1 - taxaMLPercent) - taxaMLFixa) - custoTotalFabricacao

  const handleSalvarCatalogo = () => {
    if (onAplicarAoProduto) {
      onAplicarAoProduto({
        nome: nomePeca || 'Nova Peça Impressão 3D',
        preco_custo: custoTotalFabricacao.toFixed(2),
        preco_venda: precoBalcao.toFixed(2),
        descricao: `Peso: ${pesoGramas}g | Tempo de Impressão: ${horasImpressao}h | Impressora: Bambu Lab A1 | Matéria-prima: ${custoFilamentoKg}/kg`,
      })
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-purple-700 to-indigo-800 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Calculator className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Calculadora de Precificação 3D</h2>
              <p className="text-xs text-purple-200">
                Fórmula oficial CLA MAKER LAB (Bambu Lab A1, Custos Fixos, Balcão, Shopee e Mercado Livre)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white text-lg">✕</button>
        </div>

        {/* Corpo da Calculadora */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Seção 1: Dados da Peça */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              1. Dados do Fatiador / STL
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3 space-y-1">
                <Label htmlFor="nomePeca">Nome da Peça / Modelo</Label>
                <Input
                  id="nomePeca"
                  placeholder="Ex: Mascote do Botafogo ou Boneco Mario 28cm"
                  value={nomePeca}
                  onChange={(e) => setNomePeca(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="pesoGramas">Peso da Peça (gramas) *</Label>
                <Input
                  id="pesoGramas"
                  type="number"
                  min="1"
                  step="any"
                  value={pesoGramas}
                  onChange={(e) => setPesoGramas(Number(e.target.value))}
                />
                <span className="text-[11px] text-muted-foreground">Do slicer (ex: Bambu Studio)</span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="horasImpressao">Tempo de Impressão (horas) *</Label>
                <Input
                  id="horasImpressao"
                  type="number"
                  min="0.1"
                  step="any"
                  value={horasImpressao}
                  onChange={(e) => setHorasImpressao(Number(e.target.value))}
                />
                <span className="text-[11px] text-muted-foreground">Ex: 4.5 horas</span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="custoFilamentoKg">Preço do Filamento (R$/kg)</Label>
                <Input
                  id="custoFilamentoKg"
                  type="number"
                  min="1"
                  step="any"
                  value={custoFilamentoKg}
                  onChange={(e) => setCustoFilamentoKg(Number(e.target.value))}
                />
                <span className="text-[11px] text-muted-foreground">PLA / ABS (padrão R$ 99,99)</span>
              </div>
            </div>
          </div>

          {/* Seção 2: Composição do Custo Real */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border">
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-2">
              2. Composição Detalhada do Custo de Fabricação
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Matéria-Prima:</span>
                <span className="font-semibold text-foreground">{formatCurrency(custoMateriaPrima)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Energia Elétrica:</span>
                <span className="font-semibold text-foreground">{formatCurrency(custoEnergia)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Amortização Máquina:</span>
                <span className="font-semibold text-foreground">{formatCurrency(amortizacao)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">Embalagem + Refugo ({taxaFalha}%):</span>
                <span className="font-semibold text-foreground">{formatCurrency(custoEmbalagem + (custoTotalFabricacao - custoBaseDireto))}</span>
              </div>
            </div>

            <div className="border-t border-border mt-3 pt-2 flex justify-between items-baseline">
              <span className="text-xs font-bold text-muted-foreground">CUSTO TOTAL DE FABRICAÇÃO:</span>
              <span className="text-base font-extrabold text-foreground">{formatCurrency(custoTotalFabricacao)}</span>
            </div>
          </div>

          {/* Seção 3: Comparativo de Canais de Venda */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              3. Sugestão de Preço por Canal de Venda
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Balcão / Físico */}
              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 border-2 border-purple-500/40 relative">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-600 text-white inline-block mb-1">
                  Balcão / Direto (Markup 2x)
                </span>
                <div className="text-2xl font-extrabold text-purple-700 dark:text-purple-300 mt-1">
                  {formatCurrency(precoBalcao)}
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
                  <div className="flex justify-between">
                    <span>Lucro Bruto:</span>
                    <span className="font-bold text-emerald-600">+{formatCurrency(lucroBalcao)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Margem Real:</span>
                    <span className="font-semibold">{formatNumber(margemBalcao, 1)}%</span>
                  </div>
                </div>
              </div>

              {/* Shopee */}
              <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-orange-600 text-white inline-block mb-1">
                  Shopee (Frete Grátis)
                </span>
                <div className="text-2xl font-extrabold text-orange-700 dark:text-orange-300 mt-1">
                  {formatCurrency(precoShopee)}
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
                  <div className="flex justify-between">
                    <span>Taxas (20% + R$4):</span>
                    <span>{formatCurrency(precoShopee * 0.20 + 4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lucro Líquido:</span>
                    <span className="font-bold text-emerald-600">+{formatCurrency(lucroShopee)}</span>
                  </div>
                </div>
              </div>

              {/* Mercado Livre */}
              <div className="p-4 rounded-xl bg-yellow-50 dark:bg-yellow-950/40 border border-yellow-200 dark:border-yellow-800">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-yellow-500 text-slate-900 inline-block mb-1">
                  Mercado Livre (Clássico)
                </span>
                <div className="text-2xl font-extrabold text-yellow-800 dark:text-yellow-300 mt-1">
                  {formatCurrency(precoML)}
                </div>
                <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
                  <div className="flex justify-between">
                    <span>Taxas (14% + R$6,75):</span>
                    <span>{formatCurrency(precoML * 0.14 + 6.75)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lucro Líquido:</span>
                    <span className="font-bold text-emerald-600">+{formatCurrency(lucroML)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-muted/20">
          <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
          <Button
            type="button"
            onClick={handleSalvarCatalogo}
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Aplicar ao Cadastro de Produto
          </Button>
        </div>
      </div>
    </div>
  )
}
