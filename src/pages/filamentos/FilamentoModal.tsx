import { useState, useEffect } from 'react'
import { Disc, Save, X, Palette, Scale, Thermometer, MapPin, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { FilamentoItem, FilamentoMeta } from './types'

const CORES_PREDEFINIDAS = [
  { nome: 'Preto', hex: '#18181b' },
  { nome: 'Branco', hex: '#f8fafc' },
  { nome: 'Cinza', hex: '#64748b' },
  { nome: 'Vermelho', hex: '#ef4444' },
  { nome: 'Azul', hex: '#3b82f6' },
  { nome: 'Amarelo', hex: '#eab308' },
  { nome: 'Verde', hex: '#22c55e' },
  { nome: 'Laranja', hex: '#f97316' },
  { nome: 'Dourado Silk', hex: '#d97706' },
  { nome: 'Roxo', hex: '#9333ea' },
  { nome: 'Rosa', hex: '#ec4899' },
  { nome: 'Cobre / Bronze', hex: '#b45309' },
  { nome: 'Transparente', hex: '#e2e8f0' },
  { nome: 'Mármore', hex: '#cbd5e1' },
]

const TIPOS_MATERIAIS = [
  'PLA',
  'PLA Silk',
  'PLA Matte',
  'PETG',
  'ABS',
  'TPU (Flexível)',
  'ASA',
  'Resina UV',
  'Nylon (PA)',
  'HIPS',
  'Outro',
]

const MARCAS_COMUNS = [
  'Voolt3D',
  'PrintaLot',
  'Creality',
  'Esun',
  '3D Fila',
  'Sunlu',
  'Basf',
  'Outra',
]

interface FilamentoModalProps {
  open: boolean
  onClose: () => void
  filamento?: FilamentoItem | null
  onSaved: () => void
}

export function FilamentoModal({ open, onClose, filamento, onSaved }: FilamentoModalProps) {
  const { toast } = useToast()
  const isEdit = !!filamento

  // Form states
  const [tipoMaterial, setTipoMaterial] = useState('PLA')
  const [corNome, setCorNome] = useState('Preto')
  const [corHex, setCorHex] = useState('#18181b')
  const [marca, setMarca] = useState('Voolt3D')
  const [diametro, setDiametro] = useState('1.75mm')
  const [tempBico, setTempBico] = useState('200-220°C')
  const [tempMesa, setTempMesa] = useState('60°C')
  const [pesoCarretelG, setPesoCarretelG] = useState(1000)
  const [carreteisFechados, setCarreteisFechados] = useState(1)
  const [pesoAbertoG, setPesoAbertoG] = useState(1000)
  const [precoKg, setPrecoKg] = useState(99.99)
  const [estoqueMinimoG, setEstoqueMinimoG] = useState(500)
  const [localizacao, setLocalizacao] = useState('Armário Principal (Dry Box)')
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (open) {
      if (filamento) {
        setTipoMaterial(filamento.meta.tipo_material || 'PLA')
        setCorNome(filamento.meta.cor_nome || '')
        setCorHex(filamento.meta.cor_hex || '#18181b')
        setMarca(filamento.meta.marca || 'Voolt3D')
        setDiametro(filamento.meta.diametro || '1.75mm')
        setTempBico(filamento.meta.temp_bico || '200-220°C')
        setTempMesa(filamento.meta.temp_mesa || '60°C')
        setPesoCarretelG(filamento.meta.peso_carretel_g || 1000)
        setCarreteisFechados(filamento.meta.carreteis_fechados || 0)
        setPesoAbertoG(filamento.meta.peso_aberto_g || 0)
        setPrecoKg(filamento.preco_kg || 99.99)
        setEstoqueMinimoG(filamento.estoque_minimo_g || 500)
        setLocalizacao(filamento.meta.localizacao || '')
        setObservacoes(filamento.meta.observacoes || '')
      } else {
        // Reset defaults
        setTipoMaterial('PLA')
        setCorNome('Preto')
        setCorHex('#18181b')
        setMarca('Voolt3D')
        setDiametro('1.75mm')
        setTempBico('200-220°C')
        setTempMesa('60°C')
        setPesoCarretelG(1000)
        setCarreteisFechados(1)
        setPesoAbertoG(1000)
        setPrecoKg(99.99)
        setEstoqueMinimoG(500)
        setLocalizacao('Armário Principal (Dry Box)')
        setObservacoes('')
      }
    }
  }, [open, filamento])

  // Ajusta temperaturas padrão ao mudar o tipo
  const handleTipoChange = (novoTipo: string) => {
    setTipoMaterial(novoTipo)
    if (novoTipo.includes('PETG')) {
      setTempBico('230-245°C')
      setTempMesa('70-80°C')
    } else if (novoTipo.includes('ABS') || novoTipo.includes('ASA')) {
      setTempBico('235-255°C')
      setTempMesa('95-105°C')
    } else if (novoTipo.includes('TPU')) {
      setTempBico('215-230°C')
      setTempMesa('40-50°C')
    } else if (novoTipo.includes('Resina')) {
      setTempBico('Ambiente')
      setTempMesa('—')
    } else {
      setTempBico('200-220°C')
      setTempMesa('60°C')
    }
  }

  // Cálculos consolidados
  const totalPesoG = (Number(carreteisFechados) || 0) * (Number(pesoCarretelG) || 1000) + (Number(pesoAbertoG) || 0)
  const totalPesoKg = totalPesoG / 1000
  const valorTotalEstoque = totalPesoKg * (Number(precoKg) || 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!corNome.trim()) {
      toast({ variant: 'destructive', title: 'Informe o nome da cor do filamento.' })
      return
    }

    setSalvando(true)

    try {
      const nomeConsolidado = `${tipoMaterial} ${corNome} - ${marca} ${diametro}`
      const codigoGerado = isEdit
        ? filamento.codigo
        : `FIL-${tipoMaterial.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`

      const meta: FilamentoMeta = {
        tipo_material: tipoMaterial,
        cor_nome: corNome,
        cor_hex: corHex,
        marca,
        diametro,
        temp_bico: tempBico,
        temp_mesa: tempMesa,
        peso_carretel_g: Number(pesoCarretelG) || 1000,
        carreteis_fechados: Number(carreteisFechados) || 0,
        peso_aberto_g: Number(pesoAbertoG) || 0,
        localizacao,
        observacoes,
      }

      if (isEdit) {
        const { error } = await supabase
          .from('materiais')
          .update({
            nome: nomeConsolidado,
            descricao: JSON.stringify(meta),
            custo_medio: precoKg,
            estoque_atual: totalPesoKg,
            estoque_minimo: (Number(estoqueMinimoG) || 500) / 1000,
            updated_at: new Date().toISOString(),
          })
          .eq('id', filamento.id)

        if (error) throw error

        toast({
          title: 'Filamento atualizado! 🧵',
          description: `${nomeConsolidado} atualizado com ${totalPesoG}g no estoque.`,
        })
      } else {
        const { error } = await supabase
          .from('materiais')
          .insert({
            codigo: codigoGerado,
            nome: nomeConsolidado,
            descricao: JSON.stringify(meta),
            categoria: 'CONSUMIVEL',
            unidade: 'KG',
            custo_medio: precoKg,
            preco_compra_ultimo: precoKg,
            estoque_atual: totalPesoKg,
            estoque_minimo: (Number(estoqueMinimoG) || 500) / 1000,
            ativo: true,
          })

        if (error) throw error

        toast({
          title: 'Novo filamento cadastrado! 🚀',
          description: `${nomeConsolidado} adicionado ao estoque.`,
        })
      }

      onSaved()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar filamento',
        description: err.message,
      })
    } finally {
      setSalvando(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col border border-border">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center border-2 border-white/20 shadow-md transition-all"
              style={{ backgroundColor: corHex }}
            >
              <Disc className="w-5 h-5 text-white drop-shadow-md" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {isEdit ? 'Editar Filamento' : 'Cadastrar Novo Filamento / Carretel'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Controle de cores, polímeros, rolos fechados e gramas em uso na CLA MAKER LAB
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-xl p-1 rounded-md hover:bg-muted"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {/* Card Prévia Visual do Carretel */}
            <div className="p-4 rounded-xl border border-border bg-muted/30 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-full border-4 border-border shadow-inner flex items-center justify-center shrink-0 relative"
                  style={{ backgroundColor: corHex }}
                >
                  <div className="w-5 h-5 rounded-full bg-background border-2 border-border" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-black bg-orange-500 text-white">
                      {tipoMaterial}
                    </span>
                    <span className="font-bold text-foreground text-sm">{corNome || 'Sem Nome de Cor'}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {marca} • {diametro} • Bico: {tempBico} • Mesa: {tempMesa}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-muted-foreground block font-medium">Estoque Total</span>
                <span className="text-base font-bold text-orange-600 dark:text-orange-400">
                  {totalPesoG >= 1000 ? `${totalPesoKg.toFixed(2)} kg` : `${totalPesoG} g`}
                </span>
                <span className="text-[11px] text-muted-foreground block font-mono">
                  {formatCurrency(valorTotalEstoque)}
                </span>
              </div>
            </div>

            {/* Linha 1: Tipo e Cor */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Tipo do Material / Polímero *</Label>
                <select
                  value={tipoMaterial}
                  onChange={(e) => handleTipoChange(e.target.value)}
                  className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {TIPOS_MATERIAIS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Nome da Cor *</Label>
                <Input
                  value={corNome}
                  onChange={(e) => setCorNome(e.target.value)}
                  placeholder="Ex: Preto, Azul Metálico, Branco Silk..."
                  className="mt-1.5"
                />
              </div>
            </div>

            {/* Linha 2: Seletor de Cores Rápidas e Color Picker */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-orange-500" />
                  Cor Visual do Carretel (Hex)
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground uppercase">{corHex}</span>
                  <input
                    type="color"
                    value={corHex}
                    onChange={(e) => setCorHex(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border border-border"
                    title="Escolha a cor personalizada"
                  />
                </div>
              </div>

              {/* Botões de Cores Rápidas */}
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-muted/40 border border-border">
                {CORES_PREDEFINIDAS.map((c) => (
                  <button
                    key={c.nome}
                    type="button"
                    onClick={() => {
                      setCorHex(c.hex)
                      if (!corNome || corNome === 'Preto') setCorNome(c.nome)
                    }}
                    className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center ${
                      corHex === c.hex ? 'border-orange-500 ring-2 ring-orange-500/30' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.nome}
                  />
                ))}
              </div>
            </div>

            {/* Linha 3: Marca e Diâmetro */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Marca / Fabricante</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="Voolt3D, PrintaLot, etc."
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold">Diâmetro do Filamento</Label>
                <select
                  value={diametro}
                  onChange={(e) => setDiametro(e.target.value)}
                  className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="1.75mm">1.75 mm (Padrão 3D)</option>
                  <option value="2.85mm">2.85 mm</option>
                </select>
              </div>
            </div>

            {/* Linha 4: Quantidades de Estoque (Fechados + Aberto) */}
            <div className="p-4 rounded-xl border border-orange-500/30 bg-orange-50/40 dark:bg-orange-950/20 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-orange-900 dark:text-orange-200 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  Saldo em Estoque (Unidades & Gramas)
                </h4>
                <span className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                  Total: {totalPesoG} g ({totalPesoKg.toFixed(2)} kg)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-medium">Carretéis Fechados (Novos)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={carreteisFechados}
                    onChange={(e) => setCarreteisFechados(parseInt(e.target.value, 10) || 0)}
                    className="mt-1 font-bold text-center"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5 block text-center">
                    {(Number(carreteisFechados) || 0) * (Number(pesoCarretelG) || 1000)}g lacrados
                  </span>
                </div>

                <div>
                  <Label className="text-xs font-medium">Carretel em Uso (Gramas)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={pesoAbertoG}
                    onChange={(e) => setPesoAbertoG(parseInt(e.target.value, 10) || 0)}
                    className="mt-1 font-bold text-center text-orange-600 dark:text-orange-400"
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5 block text-center">
                    Resta no carretel aberto
                  </span>
                </div>

                <div>
                  <Label className="text-xs font-medium">Peso do Rolo Cheio</Label>
                  <select
                    value={pesoCarretelG}
                    onChange={(e) => setPesoCarretelG(parseInt(e.target.value, 10) || 1000)}
                    className="w-full mt-1 h-10 rounded-md border border-input bg-background px-3 text-xs text-center font-medium focus-visible:outline-none"
                  >
                    <option value="1000">1000 g (1 kg)</option>
                    <option value="500">500 g (0.5 kg)</option>
                    <option value="250">250 g</option>
                    <option value="2000">2000 g (2 kg)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Linha 5: Preço / Custo e Alerta Mínimo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-semibold">Custo por Kg (R$/kg)</Label>
                <div className="relative mt-1.5">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                    R$
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={precoKg}
                    onChange={(e) => setPrecoKg(parseFloat(e.target.value) || 0)}
                    className="pl-9 font-medium"
                  />
                </div>
                <span className="text-[11px] text-muted-foreground mt-0.5 block">
                  Padrão CLA MAKER LAB: R$ 99,99/kg
                </span>
              </div>

              <div>
                <Label className="text-xs font-semibold">Alerta de Estoque Baixo (g)</Label>
                <div className="relative mt-1.5">
                  <Input
                    type="number"
                    min="0"
                    step="50"
                    value={estoqueMinimoG}
                    onChange={(e) => setEstoqueMinimoG(parseInt(e.target.value, 10) || 0)}
                    className="font-medium"
                  />
                </div>
                <span className="text-[11px] text-muted-foreground mt-0.5 block">
                  Avisa quando o peso total for inferior a este valor
                </span>
              </div>
            </div>

            {/* Linha 6: Temperaturas e Localização */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-medium flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Temp. Bico
                </Label>
                <Input
                  value={tempBico}
                  onChange={(e) => setTempBico(e.target.value)}
                  placeholder="Ex: 200-220°C"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-medium flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-orange-500" /> Temp. Mesa
                </Label>
                <Input
                  value={tempMesa}
                  onChange={(e) => setTempMesa(e.target.value)}
                  placeholder="Ex: 60°C"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" /> Local de Guarda
                </Label>
                <Input
                  value={localizacao}
                  onChange={(e) => setLocalizacao(e.target.value)}
                  placeholder="Ex: Armário A1, Dry Box..."
                  className="mt-1 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Footer Modal */}
          <div className="px-6 py-4 border-t border-border bg-card flex items-center justify-between">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>

            <Button
              type="submit"
              disabled={salvando}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20"
            >
              <Save className="w-4 h-4 mr-1.5" />
              {salvando ? 'Salvando...' : isEdit ? 'Salvar Alterações' : 'Cadastrar Filamento'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
