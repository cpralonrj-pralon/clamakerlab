import { useState, useEffect } from 'react'
import { Plus, Trash2, ShoppingCart, Check, User, Clock, AlertTriangle, XCircle, Loader2, Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Cliente, Produto, Pedido } from '@/types/database'

interface ItemEdicao {
  id: string
  produto_id?: string | null
  descricao: string
  quantidade: number
  unidade: string
  preco_unitario: number
  custo_unitario: number
  desconto: number
  total: number
}

interface EditarPedidoModalProps {
  pedidoId: string | null
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function EditarPedidoModal({ pedidoId, open, onClose, onSuccess }: EditarPedidoModalProps) {
  const { toast } = useToast()

  const [loadingInit, setLoadingInit] = useState(true)
  const [saving, setSaving] = useState(false)

  const [clientes, setClientes] = useState<Cliente[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])

  // Dados do pedido
  const [numeroPedido, setNumeroPedido] = useState<string>('')
  const [clienteId, setClienteId] = useState<string>('')
  const [dataVenda, setDataVenda] = useState<string>('')
  const [dataEntrega, setDataEntrega] = useState<string>('')
  const [formaPagamento, setFormaPagamento] = useState<string>('PIX')
  const [statusPagamento, setStatusPagamento] = useState<string>('PENDENTE')
  const [statusPedido, setStatusPedido] = useState<string>('CONFIRMADO')
  const [observacoes, setObservacoes] = useState<string>('')
  const [descontoGeral, setDescontoGeral] = useState<number>(0)

  // Itens do pedido
  const [itens, setItens] = useState<ItemEdicao[]>([])

  useEffect(() => {
    if (open && pedidoId) {
      async function loadData() {
        setLoadingInit(true)
        try {
          const [resClientes, resProdutos, resPedido] = await Promise.all([
            supabase.from('clientes').select('*').is('deleted_at', null).order('nome'),
            supabase.from('produtos').select('*').eq('ativo', true).order('nome'),
            supabase
              .from('pedidos')
              .select('*, itens:pedido_itens(*, produto:produtos(id, nome, codigo, categoria))')
              .eq('id', pedidoId)
              .single(),
          ])

          if (resClientes.data) setClientes(resClientes.data as Cliente[])
          if (resProdutos.data) setProdutos(resProdutos.data as Produto[])

          if (resPedido.error || !resPedido.data) {
            throw new Error(resPedido.error?.message || 'Pedido não encontrado')
          }

          const ped = resPedido.data as Pedido
          setNumeroPedido(ped.numero || '')
          setClienteId(ped.cliente_id || '')
          setDataVenda(ped.data_venda || (ped.created_at ? ped.created_at.split('T')[0] : ''))
          setDataEntrega(ped.data_entrega_prevista || '')
          setFormaPagamento(ped.forma_pagamento || 'PIX')
          setStatusPagamento(ped.status_pagamento || 'PENDENTE')
          setStatusPedido(ped.status || 'CONFIRMADO')
          setObservacoes(ped.observacoes || '')
          setDescontoGeral(Number(ped.desconto || 0))

          // Carrega itens existentes
          const itensCarregados: ItemEdicao[] = (ped.itens || []).map((it) => {
            const qtd = Number(it.quantidade || 1)
            const preco = Number(it.preco_unitario || 0)
            const desc = Number(it.desconto_item || 0)
            const custo = Number(it.custo_estimado || 0)
            const total = Math.max(0, qtd * preco * (1 - desc / 100))

            return {
              id: it.id || Math.random().toString(),
              produto_id: it.produto_id || null,
              descricao: it.descricao || it.produto?.nome || '',
              quantidade: qtd,
              unidade: it.unidade || 'UN',
              preco_unitario: preco,
              custo_unitario: custo,
              desconto: desc,
              total,
            }
          })

          setItens(
            itensCarregados.length > 0
              ? itensCarregados
              : [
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
                ]
          )
        } catch (err: any) {
          toast({
            variant: 'destructive',
            title: 'Erro ao carregar pedido para edição',
            description: err.message,
          })
          onClose()
        } finally {
          setLoadingInit(false)
        }
      }

      loadData()
    }
  }, [open, pedidoId, toast, onClose])

  // Adicionar novo item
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
      toast({ title: 'O pedido deve conter ao menos 1 item.' })
      return
    }
    setItens(itens.filter((_, i) => i !== index))
  }

  // Atualizar campo do item
  const handleItemChange = (index: number, field: keyof ItemEdicao, value: any) => {
    const novosItens = [...itens]
    const item = { ...novosItens[index], [field]: value }

    // Se selecionou produto do catálogo, preenche dados automaticamente
    if (field === 'produto_id' && value) {
      const prod = produtos.find((p) => p.id === value)
      if (prod) {
        item.descricao = prod.nome
        item.unidade = prod.unidade || 'UN'
        item.preco_unitario = Number(prod.preco_venda || 0)
        item.custo_unitario = Number(prod.preco_custo || 0)
      }
    }

    const qtd = Number(item.quantidade) || 0
    const preco = Number(item.preco_unitario) || 0
    const desc = Number(item.desconto) || 0
    item.total = Math.max(0, qtd * preco * (1 - desc / 100))

    novosItens[index] = item
    setItens(novosItens)
  }

  // Totais consolidados
  const subtotal = itens.reduce((acc, it) => acc + it.quantidade * it.preco_unitario, 0)
  const descontoItens = itens.reduce((acc, it) => acc + (it.quantidade * it.preco_unitario * (it.desconto / 100)), 0)
  const totalDesconto = descontoItens + Number(descontoGeral || 0)
  const totalVenda = Math.max(0, subtotal - totalDesconto)
  const totalCusto = itens.reduce((acc, it) => acc + it.quantidade * it.custo_unitario, 0)
  const lucroBruto = totalVenda - totalCusto
  const margemPercentual = totalVenda > 0 ? (lucroBruto / totalVenda) * 100 : 0

  // Salvar alterações no pedido
  const handleSalvar = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!pedidoId) return

    if (!clienteId) {
      toast({ variant: 'destructive', title: 'Selecione um cliente para o pedido.' })
      return
    }

    // Valida itens
    for (const it of itens) {
      if (!it.descricao.trim()) {
        toast({ variant: 'destructive', title: 'Informe a descrição de todos os produtos.' })
        return
      }
      if (it.quantidade <= 0) {
        toast({ variant: 'destructive', title: 'A quantidade de cada produto deve ser maior que zero.' })
        return
      }
    }

    setSaving(true)

    try {
      // 1. Atualiza cabeçalho do pedido
      const { error: pedidoError } = await supabase
        .from('pedidos')
        .update({
          cliente_id: clienteId,
          status: statusPedido as any,
          data_venda: dataVenda || null,
          data_entrega_prevista: dataEntrega || null,
          forma_pagamento: formaPagamento,
          status_pagamento: statusPagamento,
          subtotal: subtotal.toFixed(4),
          desconto: totalDesconto.toFixed(4),
          total: totalVenda.toFixed(4),
          total_custo: totalCusto.toFixed(4),
          observacoes: observacoes || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', pedidoId)

      if (pedidoError) throw pedidoError

      // 2. Remove itens antigos e insere os itens atualizados (cascade safe)
      const { error: delError } = await supabase
        .from('pedido_itens')
        .delete()
        .eq('pedido_id', pedidoId)

      if (delError) throw delError

      const novosItensPayload = itens.map((it, idx) => ({
        pedido_id: pedidoId,
        produto_id: it.produto_id || null,
        descricao: it.descricao,
        quantidade: it.quantidade.toString(),
        unidade: it.unidade,
        preco_unitario: it.preco_unitario.toFixed(4),
        desconto_item: it.desconto.toFixed(4),
        custo_estimado: it.custo_unitario.toFixed(4),
        ordem: idx + 1,
      }))

      const { error: itensError } = await supabase
        .from('pedido_itens')
        .insert(novosItensPayload)

      if (itensError) throw itensError

      toast({
        title: 'Pedido atualizado com sucesso! 🎉',
        description: `O pedido ${numeroPedido} foi recalculado com ${itens.length} produto(s) no valor total de ${formatCurrency(totalVenda)}.`,
      })

      onSuccess()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao atualizar pedido',
        description: err.message,
      })
    } finally {
      setSaving(false)
    }
  }

  // Ação rápida: Cancelar Pedido
  const handleCancelarPedido = async () => {
    if (!pedidoId) return
    const confirma = window.confirm(`Deseja realmente CANCELAR o pedido ${numeroPedido}? Essa ação alterará o status do pedido e do pagamento para CANCELADO.`)
    if (!confirma) return

    setSaving(true)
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
        title: 'Pedido cancelado',
        description: `O pedido ${numeroPedido} foi marcado como Cancelado.`,
      })

      onSuccess()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao cancelar pedido',
        description: err.message,
      })
    } finally {
      setSaving(false)
    }
  }

  // Ação rápida: Confirmar Pagamento como Pago
  const handleMarcarComoPago = () => {
    setStatusPagamento('PAGO')
    toast({
      title: 'Status alterado para PAGO',
      description: 'Lembre-se de clicar em "Salvar Alterações" para confirmar.',
    })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col border border-border">
        {/* Header Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                Editar Pedido / Venda <span className="font-mono text-orange-600 dark:text-orange-400">{numeroPedido}</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Atualize status de pagamento, inclua novos produtos e ajuste quantidades e valores.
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

        {loadingInit ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
            <p className="text-sm text-muted-foreground">Carregando detalhes do pedido...</p>
          </div>
        ) : (
          <form onSubmit={handleSalvar} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Barra de Status e Ações Rápidas */}
              <div className="p-4 rounded-xl border border-border bg-muted/20 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Status do Pagamento</Label>
                    <select
                      value={statusPagamento}
                      onChange={(e) => setStatusPagamento(e.target.value)}
                      className="mt-1 block h-9 w-44 rounded-md border border-input bg-background px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="PENDENTE">⏳ PENDENTE</option>
                      <option value="PAGO">✅ PAGO</option>
                      <option value="CANCELADO">❌ CANCELADO</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs text-muted-foreground">Status da Produção / Pedido</Label>
                    <select
                      value={statusPedido}
                      onChange={(e) => setStatusPedido(e.target.value)}
                      className="mt-1 block h-9 w-44 rounded-md border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="CONFIRMADO">Confirmado</option>
                      <option value="EM_PRODUCAO">Em Produção</option>
                      <option value="PRODUZIDO">Pronto / Produzido</option>
                      <option value="ENTREGUE">Entregue</option>
                      <option value="CANCELADO">Cancelado</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {statusPagamento !== 'PAGO' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleMarcarComoPago}
                      className="h-9 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300"
                    >
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Mudar para Pago
                    </Button>
                  )}

                  {statusPedido !== 'CANCELADO' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCancelarPedido}
                      className="h-9 text-xs border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                    >
                      <XCircle className="w-3.5 h-3.5 mr-1" />
                      Cancelar Pedido
                    </Button>
                  )}
                </div>
              </div>

              {/* Informações Principais */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <Label className="text-xs font-semibold">Cliente *</Label>
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome} {c.cpf_cnpj ? `(${c.cpf_cnpj})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-semibold">Data da Venda</Label>
                  <Input
                    type="date"
                    value={dataVenda}
                    onChange={(e) => setDataVenda(e.target.value)}
                    className="mt-1.5 text-sm"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold">Forma de Pagamento</Label>
                  <select
                    value={formaPagamento}
                    onChange={(e) => setFormaPagamento(e.target.value)}
                    className="w-full mt-1.5 h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="PIX">PIX</option>
                    <option value="DINHEIRO">Dinheiro</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="CARTAO_DEBITO">Cartão de Débito</option>
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
              </div>

              {/* Seção de Produtos / Itens do Pedido */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <span>Produtos e Peças do Pedido</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      ({itens.length} {itens.length === 1 ? 'item' : 'itens'})
                    </span>
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddItem}
                    className="text-xs h-8 border-orange-200 text-orange-600 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Mais Produtos
                  </Button>
                </div>

                <div className="border border-border rounded-lg overflow-hidden bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/60 border-b border-border">
                        <tr>
                          <th className="text-left px-3 py-2.5 w-64 font-semibold text-muted-foreground">Produto / Catálogo</th>
                          <th className="text-left px-3 py-2.5 font-semibold text-muted-foreground">Descrição Personalizada</th>
                          <th className="text-right px-3 py-2.5 w-20 font-semibold text-muted-foreground">Qtd</th>
                          <th className="text-right px-3 py-2.5 w-24 font-semibold text-muted-foreground">Preço Unit.</th>
                          <th className="text-right px-3 py-2.5 w-20 font-semibold text-muted-foreground">Desc (%)</th>
                          <th className="text-right px-3 py-2.5 w-28 font-semibold text-muted-foreground">Total</th>
                          <th className="text-center px-2 py-2.5 w-12 font-semibold text-muted-foreground">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {itens.map((it, idx) => (
                          <tr key={it.id} className="hover:bg-muted/30">
                            {/* Seleção do Catálogo */}
                            <td className="p-2">
                              <select
                                value={it.produto_id || ''}
                                onChange={(e) => handleItemChange(idx, 'produto_id', e.target.value)}
                                className="w-full h-8 rounded border border-input bg-background px-2 text-xs focus-visible:outline-none"
                              >
                                <option value="">Item Avulso / Manual</option>
                                {produtos.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.nome} ({formatCurrency(Number(p.preco_venda || 0))})
                                  </option>
                                ))}
                              </select>
                            </td>

                            {/* Descrição */}
                            <td className="p-2">
                              <Input
                                value={it.descricao}
                                onChange={(e) => handleItemChange(idx, 'descricao', e.target.value)}
                                placeholder="Nome da peça impressa"
                                className="h-8 text-xs"
                              />
                            </td>

                            {/* Quantidade */}
                            <td className="p-2">
                              <Input
                                type="number"
                                min="0.01"
                                step="any"
                                value={it.quantidade}
                                onChange={(e) => handleItemChange(idx, 'quantidade', parseFloat(e.target.value) || 0)}
                                className="h-8 text-xs text-right font-medium"
                              />
                            </td>

                            {/* Preço Unitário */}
                            <td className="p-2">
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={it.preco_unitario}
                                onChange={(e) => handleItemChange(idx, 'preco_unitario', parseFloat(e.target.value) || 0)}
                                className="h-8 text-xs text-right"
                              />
                            </td>

                            {/* Desconto Item % */}
                            <td className="p-2">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                value={it.desconto}
                                onChange={(e) => handleItemChange(idx, 'desconto', parseFloat(e.target.value) || 0)}
                                className="h-8 text-xs text-right"
                              />
                            </td>

                            {/* Total da Linha */}
                            <td className="p-2 text-right font-bold text-foreground">
                              {formatCurrency(it.total)}
                            </td>

                            {/* Remover */}
                            <td className="p-2 text-center">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveItem(idx)}
                                className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                                title="Remover item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Observações e Resumo Financeiro */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <Label className="text-xs font-semibold">Observações do Pedido</Label>
                  <textarea
                    rows={3}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Instruções de produção, cores de filamento, dados de entrega ou observações de pagamento..."
                    className="w-full mt-1.5 rounded-md border border-input bg-background p-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                {/* Box de Totais */}
                <div className="bg-muted/40 rounded-xl p-4 border border-border space-y-2 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal dos Itens:</span>
                    <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
                  </div>

                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Desconto Adicional (R$):</span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={descontoGeral}
                      onChange={(e) => setDescontoGeral(parseFloat(e.target.value) || 0)}
                      className="w-24 h-7 text-xs text-right font-medium"
                    />
                  </div>

                  {totalDesconto > 0 && (
                    <div className="flex justify-between text-red-500 font-medium">
                      <span>Desconto Total:</span>
                      <span>-{formatCurrency(totalDesconto)}</span>
                    </div>
                  )}

                  <div className="border-t border-border pt-2 flex justify-between items-center text-base font-bold">
                    <span className="text-foreground">Total do Pedido:</span>
                    <span className="text-orange-600 dark:text-orange-400 text-lg">
                      {formatCurrency(totalVenda)}
                    </span>
                  </div>

                  <div className="flex justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                    <span>Custo Estimado (Filamento + Energia):</span>
                    <span>{formatCurrency(totalCusto)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <span>Lucro Bruto Estimado:</span>
                    <span>+{formatCurrency(lucroBruto)} ({margemPercentual.toFixed(1)}%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="px-6 py-4 border-t border-border bg-card flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={saving}
              >
                Cancelar Edição
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-semibold shadow-sm"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Gravando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-1.5" />
                      Salvar Alterações
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
