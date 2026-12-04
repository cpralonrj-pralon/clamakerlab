import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Edit2, Tag, Calculator,
  ChevronLeft, ChevronRight, RefreshCw, CheckCircle2, XCircle, TrendingUp
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatNumber, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CalculadoraPrecificacaoModal } from './CalculadoraPrecificacaoModal'
import type { Produto } from '@/types/database'

const produtoSchema = z.object({
  codigo: z.string().optional().nullable(),
  nome: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(200),
  descricao: z.string().max(500).optional().nullable(),
  categoria: z.string().min(1, 'Selecione ou informe a categoria'),
  unidade: z.string().min(1, 'Selecione a unidade'),
  preco_custo: z.string().refine((val) => !isNaN(Number(val.replace(',', '.'))) && Number(val.replace(',', '.')) >= 0, {
    message: 'Preço de custo deve ser positivo',
  }),
  preco_venda: z.string().refine((val) => !isNaN(Number(val.replace(',', '.'))) && Number(val.replace(',', '.')) >= 0, {
    message: 'Preço de venda deve ser positivo',
  }),
  ativo: z.boolean().default(true),
})

type ProdutoForm = z.infer<typeof produtoSchema>

const PAGE_SIZE = 10

const categoriasPadrao = [
  'Impressão 3D',
  'Decoração',
  'Geek / Colecionáveis',
  'Chaveiros & Brindes',
  'Casa & Organização',
  'Religioso & Sacro',
  'Natalino',
  'Utilidades & Suportes',
  'Brindes & Personalizados',
  'Outros',
]

interface ProdutoModalProps {
  open: boolean
  onClose: () => void
  produto?: Produto | null
  onSaved: () => void
}

function ProdutoModal({ open, onClose, produto, onSaved }: ProdutoModalProps) {
  const { toast } = useToast()
  const isEdit = !!produto

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProdutoForm>({
    resolver: zodResolver(produtoSchema),
    defaultValues: {
      categoria: 'Comunicação Visual',
      unidade: 'UN',
      preco_custo: '0.00',
      preco_venda: '0.00',
      ativo: true,
    },
  })

  const watchCusto = watch('preco_custo') || '0'
  const watchVenda = watch('preco_venda') || '0'

  const custoNum = Number(watchCusto.toString().replace(',', '.')) || 0
  const vendaNum = Number(watchVenda.toString().replace(',', '.')) || 0
  const lucroNum = vendaNum - custoNum
  const margemPercentual = vendaNum > 0 ? (lucroNum / vendaNum) * 100 : 0

  useEffect(() => {
    if (open) {
      if (produto) {
        reset({
          codigo: produto.codigo,
          nome: produto.nome,
          descricao: produto.descricao,
          categoria: produto.categoria,
          unidade: produto.unidade,
          preco_custo: Number(produto.preco_custo || 0).toFixed(2),
          preco_venda: Number(produto.preco_venda || 0).toFixed(2),
          ativo: produto.ativo,
        })
      } else {
        reset({
          categoria: 'Comunicação Visual',
          unidade: 'UN',
          preco_custo: '0.00',
          preco_venda: '0.00',
          ativo: true,
        })
      }
    }
  }, [open, produto, reset])

  const onSubmit = async (data: ProdutoForm) => {
    let codigoFinal = data.codigo?.trim()
    if (!codigoFinal && !isEdit) {
      try {
        const { data: todosProds } = await supabase
          .from('produtos')
          .select('codigo')
          .order('codigo', { ascending: false })
          .limit(30)

        let maxNum = 170
        todosProds?.forEach((p) => {
          const m = p.codigo?.match(/\d+/)
          if (m) {
            const num = parseInt(m[0], 10)
            if (num > maxNum) maxNum = num
          }
        })
        codigoFinal = `PRD-${String(maxNum + 1).padStart(5, '0')}`
      } catch {
        codigoFinal = `PRD-${Date.now().toString().slice(-5)}`
      }
    }

    const payload: any = {
      nome: data.nome.trim(),
      descricao: data.descricao || null,
      categoria: data.categoria,
      unidade: data.unidade,
      preco_custo: parseFloat(data.preco_custo.replace(',', '.')) || 0,
      preco_venda: parseFloat(data.preco_venda.replace(',', '.')) || 0,
      ativo: data.ativo,
    }

    if (codigoFinal) {
      payload.codigo = codigoFinal
    }

    let error
    if (isEdit) {
      ;({ error } = await supabase.from('produtos').update(payload).eq('id', produto!.id))
    } else {
      ;({ error } = await supabase.from('produtos').insert(payload))
    }

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao salvar produto', description: error.message })
      return
    }

    toast({
      variant: 'default',
      title: isEdit ? 'Produto atualizado' : 'Produto cadastrado',
      description: `${data.nome} (${codigoFinal || ''}) foi salvo com sucesso no catálogo.`,
    })
    onSaved()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold">{isEdit ? 'Editar Produto / Serviço' : 'Novo Produto / Serviço'}</h2>
            <p className="text-xs text-muted-foreground">Itens disponíveis para venda e pedidos</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <Label htmlFor="nome">Nome do Produto ou Peça 3D *</Label>
                <Input id="nome" {...register('nome')} placeholder="Ex: Mascote do Botafogo, Caixa Figurinhas..." />
                {errors.nome && <p className="text-destructive text-xs">{errors.nome.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="codigo">Código (opcional)</Label>
                <Input id="codigo" {...register('codigo')} placeholder="Ex: PRD-00171 (auto)" />
                {errors.codigo && <p className="text-destructive text-xs">{errors.codigo.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="categoria">Categoria *</Label>
                <select
                  id="categoria"
                  {...register('categoria')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring font-medium"
                >
                  {categoriasPadrao.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="unidade">Unidade *</Label>
                <select
                  id="unidade"
                  {...register('unidade')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="UN">UN (Unidade)</option>
                  <option value="KIT">KIT (Conjunto)</option>
                  <option value="PAR">PAR (Par)</option>
                  <option value="CENTO">Cento (100 un)</option>
                  <option value="KG">KG (Quilograma)</option>
                  <option value="HORA">Hora (Impressão)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="preco_custo">Preço de Custo (R$)</Label>
                <Input id="preco_custo" {...register('preco_custo')} placeholder="0.00" />
                {errors.preco_custo && <p className="text-destructive text-xs">{errors.preco_custo.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="preco_venda">Preço de Venda (R$) *</Label>
                <Input id="preco_venda" {...register('preco_venda')} placeholder="0.00" />
                {errors.preco_venda && <p className="text-destructive text-xs">{errors.preco_venda.message}</p>}
              </div>
            </div>

            {/* Prévia de Margem e Lucro */}
            <div className="p-3 rounded-lg bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 flex justify-between items-center text-xs">
              <div>
                <span className="text-orange-700 dark:text-orange-300 block font-semibold">Lucro Bruto Estimado:</span>
                <span className="text-sm font-bold text-foreground">{formatCurrency(lucroNum)}</span>
              </div>
              <div className="text-right">
                <span className="text-orange-700 dark:text-orange-300 block font-semibold">Margem de Lucro:</span>
                <span className={cn('text-sm font-bold', margemPercentual >= 30 ? 'text-emerald-600' : 'text-amber-600')}>
                  {formatNumber(margemPercentual, 1)}%
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="descricao">Descrição / Detalhes</Label>
              <textarea
                id="descricao"
                rows={2}
                placeholder="Ex: Incluso acabamento com bastão de madeira, ponteiras plásticas e cordinha para pendurar..."
                {...register('descricao')}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" id="ativo" {...register('ativo')} className="h-4 w-4 rounded border-gray-300 text-primary" />
              <Label htmlFor="ativo" className="cursor-pointer">Produto ativo para vendas</Label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20"
            >
              {isSubmitting ? 'Salvando...' : isEdit ? 'Salvar Alterações' : 'Cadastrar Produto'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ProdutosPage() {
  const { toast } = useToast()
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [categoriaFilter, setCategoriaFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalCalcOpen, setModalCalcOpen] = useState(false)
  const [selected, setSelected] = useState<Produto | null>(null)

  const fetchProdutos = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('produtos')
      .select('*', { count: 'exact' })
      .order('nome')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (search.trim()) {
      query = query.or(`nome.ilike.%${search}%,codigo.ilike.%${search}%`)
    }
    if (categoriaFilter) {
      query = query.eq('categoria', categoriaFilter)
    }

    const { data, count, error } = await query

    if (error) {
      // Se a tabela produtos ainda não estiver criada no Supabase, orientar amigavelmente
      if (error.message.includes('relation "public.produtos" does not exist')) {
        toast({
          variant: 'destructive',
          title: 'Tabela de produtos pendente',
          description: 'Execute a migration 002_produtos_e_vendas.sql no Supabase SQL Editor.',
        })
      } else {
        toast({ variant: 'destructive', title: 'Erro ao listar produtos', description: error.message })
      }
    } else {
      setProdutos((data as Produto[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [page, search, categoriaFilter, toast])

  useEffect(() => {
    fetchProdutos()
  }, [fetchProdutos])

  const handleToggleAtivo = async (p: Produto) => {
    const { error } = await supabase.from('produtos').update({ ativo: !p.ativo }).eq('id', p.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      fetchProdutos()
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Catálogo de Produtos & Serviços</h1>
          <p className="text-muted-foreground text-sm">
            Produtos acabados e serviços configurados com preço de venda e margem de lucro
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setModalCalcOpen(true)}
            className="border-purple-300 text-purple-700 dark:text-purple-300 hover:bg-purple-50"
          >
            <Calculator className="w-4 h-4 mr-1.5" />
            Calculadora 3D
          </Button>
          <Button onClick={() => { setSelected(null); setModalOpen(true) }}>
            <Plus className="w-4 h-4 mr-1" />
            Novo Produto
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou código do produto..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <select
              value={categoriaFilter}
              onChange={(e) => { setCategoriaFilter(e.target.value); setPage(0) }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todas as categorias</option>
              {categoriasPadrao.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <Button variant="outline" size="icon" onClick={fetchProdutos} title="Atualizar">
              <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Produto / Código</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Categoria</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Preço de Custo</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Preço de Venda</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Margem</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ações</th>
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
              ) : produtos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Tag className="w-10 h-10 text-muted-foreground/40" />
                      <p className="font-medium text-foreground">Nenhum produto cadastrado no catálogo</p>
                      <p className="text-xs text-muted-foreground">Cadastre seus produtos para vendê-los rapidamente nas vendas.</p>
                      <Button size="sm" onClick={() => { setSelected(null); setModalOpen(true) }}>
                        Cadastrar primeiro produto
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                produtos.map((p) => {
                  const custo = Number(p.preco_custo || 0)
                  const venda = Number(p.preco_venda || 0)
                  const lucro = venda - custo
                  const margem = venda > 0 ? (lucro / venda) * 100 : 0

                  return (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950 flex items-center justify-center text-purple-700 dark:text-purple-300 text-xs font-bold shrink-0">
                            <Tag className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-mono text-xs text-muted-foreground">{p.codigo || '—'}</span>
                            <p className="font-medium text-foreground leading-tight">{p.nome}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted">
                          {p.categoria}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {formatCurrency(custo)} <span className="text-xs font-normal">/{p.unidade}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-foreground">
                        {formatCurrency(venda)} <span className="text-xs text-muted-foreground font-normal">/{p.unidade}</span>
                      </td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">
                        <span className={cn('font-semibold text-xs', margem >= 40 ? 'text-emerald-600' : 'text-amber-600')}>
                          +{formatCurrency(lucro)} ({formatNumber(margem, 0)}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          p.ativo ? 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300' : 'bg-gray-100 text-gray-800'
                        )}>
                          {p.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title={p.ativo ? 'Desativar' : 'Ativar'}
                            onClick={() => handleToggleAtivo(p)}
                          >
                            {p.ativo ? (
                              <XCircle className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar"
                            onClick={() => { setSelected(p); setModalOpen(true) }}
                          >
                            <Edit2 className="w-4 h-4 text-muted-foreground" />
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

      <ProdutoModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null) }}
        produto={selected}
        onSaved={fetchProdutos}
      />

      <CalculadoraPrecificacaoModal
        open={modalCalcOpen}
        onClose={() => setModalCalcOpen(false)}
        onAplicarAoProduto={(dados) => {
          setSelected({
            id: '',
            codigo: '',
            nome: dados.nome,
            descricao: dados.descricao,
            categoria: 'Impressão 3D',
            unidade: 'UN',
            preco_custo: dados.preco_custo,
            preco_venda: dados.preco_venda,
            lucro_estimado: (Number(dados.preco_venda) - Number(dados.preco_custo)).toFixed(4),
            ativo: true,
            created_at: '',
            updated_at: '',
          })
          setModalOpen(true)
        }}
      />
    </div>
  )
}
