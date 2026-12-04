import { useState, useEffect } from 'react'
import { Plus, Trash2, ShoppingCart, Check, User } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Cliente, Produto } from '@/types/database'

interface ItemVenda {
  id: string
  produto_id?: string
  descricao: string
  quantidade: number
  unidade: string
  preco_unitario: number
  custo_unitario: number
  desconto: number
  total: number
}

interface NovaVendaModalProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function NovaVendaModal({ open, onClose, onSuccess }: NovaVendaModalProps) {
  const { toast } = useToast()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [loadingInit, setLoadingInit] = useState(true)
  const [saving, setSaving] = useState(false)

  // Dados do formulário
  const [clienteId, setClienteId] = useState<string>('')
  const [dataVenda, setDataVenda] = useState<string>(new Date().toISOString().split('T')[0])
  const [dataEntrega, setDataEntrega] = useState<string>('')
  const [formaPagamento, setFormaPagamento] = useState<string>('PIX')
  const [statusPagamento, setStatusPagamento] = useState<string>('PAGO')
  const [observacoes, setObservacoes] = useState<string>('')
  const [descontoGeral, setDescontoGeral] = useState<number>(0)

  // Itens da venda
  const [itens, setItens] = useState<ItemVenda[]>([])

  // Carrega clientes e produtos ativos
  useEffect(() => {
    if (open) {
      async function loadData() {
        setLoadingInit(true)
        const [resClientes, resProdutos] = await Promise.all([
          supabase.from('clientes').select('*').is('deleted_at', null).order('nome'),
          supabase.from('produtos').select('*').eq('ativo', true).order('nome'),
        ])

        if (resClientes.data) {
          setClientes(resClientes.data as Cliente[])
          // Seleciona o cliente padrão se existir ou o primeiro
          const padrao = resClientes.data.find((c) => c.nome.includes('Consumidor') || c.nome.includes('Balcão'))
          setClienteId(padrao ? padrao.id : resClientes.data[0]?.id || '')
        }
        if (resProdutos.data) {
          setProdutos(resProdutos.data as Produto[])
        }
        setLoadingInit(false)
      }
      loadData()
      // Reseta itens ao abrir
      setItens([
        {
          id: Math.random().toString(),
          descricao: '',
          quantidade: 1,
          unidade: 'UN',
          preco_unitario: 0,
          custo_unitario: 0,
          desconto: 0,
          total: 0,
        },
      ])
      setDescontoGeral(0)
      setObservacoes('')
    }
  }, [open])

  // Adicionar linha de item
  const handleAddItem = () => {
    setItens([
      ...itens,
      {
        id: Math.random().toString(),
        descricao: '',
        quantidade: 1,
        unidade: 'UN',
        preco_unitario: 0,
        custo_unitario: 0,
        desconto: 0,
        total: 0,
      },
    ])
  }

  // Remover linha
  const handleRemoveItem = (index: number) => {
    if (itens.length === 1) {
      toast({ title: 'A venda deve conter ao menos 1 item.' })
      return
    }
    setItens(itens.filter((_, i) => i !== index))
  }

  // Atualizar campo do item
  const handleItemChange = (index: number, field: keyof ItemVenda, value: any) => {
    const novosItens = [...itens]
    const item = { ...novosItens[index], [field]: value }

    // Se selecionou produto do catálogo, preenche dados automaticamente
    if (field === 'produto_id' && value) {
      const prod = produtos.find((p) => p.id === value)
      if (prod) {
        item.descricao = prod.nome
        item.unidade = prod.unidade
        item.preco_unitario = Number(prod.preco_venda || 0)
        item.custo_unitario = Number(prod.preco_custo || 0)
      }
    }

    // Recalcula total da linha
    const qtd = Number(item.quantidade) || 0
    const preco = Number(item.preco_unitario) || 0
    const desc = Number(item.desconto) || 0
    item.total = Math.max(0, qtd * preco - desc)

    novosItens[index] = item
    setItens(novosItens)
  }

  // Cálculos consolidados da venda
  const subtotal = itens.reduce((acc, it) => acc + (it.quantidade * it.preco_unitario), 0)
  const descontoItens = itens.reduce((acc, it) => acc + Number(it.desconto || 0), 0)
  const totalDesconto = descontoItens + Number(descontoGeral || 0)
  const totalVenda = Math.max(0, subtotal - totalDesconto)
  const totalCusto = itens.reduce((acc, it) => acc + (it.quantidade * it.custo_unitario), 0)
  const lucroBruto = totalVenda - totalCusto

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!clienteId) {
      toast({ variant: 'destructive', title: 'Selecione um cliente para a venda.' })
      return
    }

    // Valida itens
    for (const it of itens) {
      if (!it.descricao.trim()) {
        toast({ variant: 'destructive', title: 'Informe a descrição de todos os itens.' })
        return
      }
      if (it.quantidade <= 0) {
        toast({ variant: 'destructive', title: 'Quantidade deve ser maior que zero.' })
        return
      }
    }

    setSaving(true)

    // Pega usuário logado
    const { data: authData } = await supabase.auth.getUser()
    const userId = authData?.user?.id

    if (!userId) {
      toast({ variant: 'destructive', title: 'Sessão expirada. Faça login novamente.' })
      setSaving(false)
      return
    }

    // 1. Cria o Pedido (Venda)
    const { data: pedidoData, error: pedidoError } = await supabase
      .from('pedidos')
      .insert({
        cliente_id: clienteId,
        status: 'CONFIRMADO',
        data_venda: dataVenda,
        data_entrega_prevista: dataEntrega || null,
        forma_pagamento: formaPagamento,
        status_pagamento: statusPagamento,
        subtotal: subtotal.toFixed(4),
        desconto: totalDesconto.toFixed(4),
        total: totalVenda.toFixed(4),
        total_custo: totalCusto.toFixed(4),
        observacoes: observacoes || null,
        user_id: userId,
      })
      .select('id, numero')
      .single()

    if (pedidoError || !pedidoData) {
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar venda',
        description: pedidoError?.message || 'Falha ao salvar cabeçalho da venda.',
      })
      setSaving(false)
      return
    }

    // 2. Insere os itens vinculados ao pedido com relacionamento direto ao catálogo
    const itensPayload = itens.map((it, idx) => ({
      pedido_id: pedidoData.id,
      produto_id: it.produto_id || null,
      descricao: it.descricao,
      quantidade: it.quantidade.toString(),
      unidade: it.unidade,
      preco_unitario: it.preco_unitario.toFixed(4),
      desconto_item: it.desconto.toFixed(4),
      custo_estimado: it.custo_unitario.toFixed(4),
      ordem: idx + 1,
    }))

    const { error: itensError } = await supabase.from('pedido_itens').insert(itensPayload)

    if (itensError) {
      toast({
        variant: 'destructive',
        title: 'Aviso nos itens',
        description: 'Venda criada, mas ocorreu falha ao salvar detalhe dos itens: ' + itensError.message,
      })
    } else {
      toast({
        variant: 'default',
        title: 'Venda realizada com sucesso!',
        description: `Pedido ${pedidoData.numero} gravado no valor de ${formatCurrency(totalVenda)}.`,
      })
    }

    setSaving(false)
    onSuccess()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col border border-border">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-500 flex items-center justify-center text-white shadow-sm shadow-orange-500/20">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Registrar Nova Venda</h2>
              <p className="text-xs text-muted-foreground">Lançamento direto com cálculo de faturamento e lucro</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Seção 1: Cliente e Data */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="cliente">Cliente *</Label>
              <select
                id="cliente"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} {c.cpf_cnpj ? `(${c.cpf_cnpj})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="dataVenda">Data da Venda *</Label>
              <Input
                id="dataVenda"
                type="date"
                value={dataVenda}
                onChange={(e) => setDataVenda(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="dataEntrega">Previsão de Entrega</Label>
              <Input
                id="dataEntrega"
                type="date"
                value={dataEntrega}
                onChange={(e) => setDataEntrega(e.target.value)}
              />
            </div>
          </div>

          {/* Seção 2: Itens da Venda */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Itens da Venda ({itens.length})
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                <Plus className="w-4 h-4 mr-1" /> Adicionar Item
              </Button>
            </div>

            <div className="border border-border rounded-lg overflow-hidden">
              <div className="bg-muted/60 px-3 py-2 grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground">
                <div className="col-span-5">Produto / Descrição</div>
                <div className="col-span-2 text-right">Qtd</div>
                <div className="col-span-2 text-right">Preço Unit. (R$)</div>
                <div className="col-span-2 text-right">Total (R$)</div>
                <div className="col-span-1 text-center">Excluir</div>
              </div>

              <div className="divide-y divide-border">
                {itens.map((item, idx) => (
                  <div key={item.id} className="p-3 grid grid-cols-12 gap-2 items-center text-sm">
                    {/* Seleção de Produto ou Digitação */}
                    <div className="col-span-5 space-y-1">
                      {produtos.length > 0 && (
                        <select
                          value={item.produto_id || ''}
                          onChange={(e) => handleItemChange(idx, 'produto_id', e.target.value)}
                          className="h-8 w-full rounded border border-input bg-background px-2 text-xs mb-1"
                        >
                          <option value="">-- Escolher do Catálogo --</option>
                          {produtos.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome} — {formatCurrency(p.preco_venda)}/{p.unidade}
                            </option>
                          ))}
                        </select>
                      )}
                      <Input
                        placeholder="Descrição do produto ou serviço..."
                        value={item.descricao}
                        onChange={(e) => handleItemChange(idx, 'descricao', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>

                    {/* Quantidade */}
                    <div className="col-span-2">
                      <Input
                        type="number"
                        min="0.01"
                        step="any"
                        value={item.quantidade}
                        onChange={(e) => handleItemChange(idx, 'quantidade', Number(e.target.value))}
                        className="h-8 text-right text-xs"
                      />
                    </div>

                    {/* Preço Unitário */}
                    <div className="col-span-2">
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        value={item.preco_unitario}
                        onChange={(e) => handleItemChange(idx, 'preco_unitario', Number(e.target.value))}
                        className="h-8 text-right text-xs"
                      />
                    </div>

                    {/* Total Linha */}
                    <div className="col-span-2 text-right font-semibold text-sm">
                      {formatCurrency(item.total)}
                    </div>

                    {/* Botão Remover */}
                    <div className="col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Seção 3: Pagamento e Totais */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Pagamento */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="formaPagamento">Forma de Pagamento</Label>
                  <select
                    id="formaPagamento"
                    value={formaPagamento}
                    onChange={(e) => setFormaPagamento(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="PIX">PIX</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="CARTAO_DEBITO">Cartão de Débito</option>
                    <option value="DINHEIRO">Dinheiro</option>
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="A_PRAZO">A Prazo / Faturado</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="statusPagamento">Status do Pagamento</Label>
                  <select
                    id="statusPagamento"
                    value={statusPagamento}
                    onChange={(e) => setStatusPagamento(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="PAGO">Pago / Liquidado</option>
                    <option value="PENDENTE">Pendente</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="obs">Observações do Pedido</Label>
                <textarea
                  id="obs"
                  rows={2}
                  placeholder="Instruções de acabamento, detalhes da entrega ou do cliente..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
              </div>
            </div>

            {/* Painel de Fechamento */}
            <div className="p-4 rounded-xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/60 space-y-3">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal Itens:</span>
                <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
              </div>

              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>Desconto Geral (R$):</span>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={descontoGeral}
                  onChange={(e) => setDescontoGeral(Number(e.target.value))}
                  className="h-8 w-28 text-right text-xs bg-background"
                />
              </div>

              <div className="border-t border-orange-200 dark:border-orange-800/60 pt-3 flex justify-between items-baseline">
                <span className="text-base font-bold text-foreground">Total da Venda:</span>
                <span className="text-2xl font-black text-orange-600 dark:text-orange-400">
                  {formatCurrency(totalVenda)}
                </span>
              </div>

              {totalCusto > 0 && (
                <div className="border-t border-dashed border-orange-200 dark:border-orange-800/60 pt-2 flex justify-between text-xs text-muted-foreground">
                  <span>Custo Estimado: {formatCurrency(totalCusto)}</span>
                  <span className="font-semibold text-emerald-600">
                    Lucro Bruto: +{formatCurrency(lucroBruto)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={saving} className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20">
              Concluir e Salvar Venda
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
