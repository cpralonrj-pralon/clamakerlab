import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Edit2, Trash2, Package, AlertTriangle,
  ChevronLeft, ChevronRight, RefreshCw, CheckCircle2, XCircle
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
import { Card, CardContent } from '@/components/ui/card'
import type { Material, MaterialCategoria, MaterialUnidade, Fornecedor } from '@/types/database'

const materialSchema = z.object({
  codigo: z.string().optional().nullable(),
  nome: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(200),
  descricao: z.string().max(500).optional().nullable(),
  categoria: z.enum(['SUBSTRATO', 'TINTA', 'ACABAMENTO', 'EMBALAGEM', 'CONSUMIVEL', 'OUTRO'] as const),
  unidade: z.enum(['UN', 'M', 'M2', 'KG', 'L', 'ML', 'G', 'CX', 'RL', 'FLS'] as const),
  custo_medio: z.string().refine((val) => !isNaN(Number(val.replace(',', '.'))) && Number(val.replace(',', '.')) >= 0, {
    message: 'Custo médio deve ser um número positivo',
  }),
  estoque_minimo: z.string().refine((val) => !isNaN(Number(val.replace(',', '.'))) && Number(val.replace(',', '.')) >= 0, {
    message: 'Estoque mínimo deve ser um número positivo',
  }),
  estoque_maximo: z.string().optional().nullable(),
  fornecedor_id: z.string().optional().nullable(),
  ativo: z.boolean().default(true),
})

type MaterialForm = z.infer<typeof materialSchema>

const PAGE_SIZE = 10

const categoriaLabels: Record<MaterialCategoria, string> = {
  SUBSTRATO: 'Substrato / Lona / Vinil',
  TINTA: 'Tinta / Solvente',
  ACABAMENTO: 'Acabamento / Ilhós / Fita',
  EMBALAGEM: 'Embalagem',
  CONSUMIVEL: 'Consumível / Limpeza',
  OUTRO: 'Outro',
}

interface MaterialModalProps {
  open: boolean
  onClose: () => void
  material?: Material | null
  fornecedores: Fornecedor[]
  onSaved: () => void
}

function MaterialModal({ open, onClose, material, fornecedores, onSaved }: MaterialModalProps) {
  const { toast } = useToast()
  const isEdit = !!material

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<MaterialForm>({
    resolver: zodResolver(materialSchema),
    defaultValues: {
      categoria: 'CONSUMIVEL',
      unidade: 'UN',
      custo_medio: '0.00',
      estoque_minimo: '0.00',
      ativo: true,
    },
  })

  useEffect(() => {
    if (open) {
      if (material) {
        reset({
          codigo: material.codigo,
          nome: material.nome,
          descricao: material.descricao,
          categoria: material.categoria,
          unidade: material.unidade,
          custo_medio: material.custo_medio.toString(),
          estoque_minimo: material.estoque_minimo.toString(),
          estoque_maximo: material.estoque_maximo ? material.estoque_maximo.toString() : '',
          fornecedor_id: material.fornecedor_id || '',
          ativo: material.ativo,
        })
      } else {
        reset({
          categoria: 'CONSUMIVEL',
          unidade: 'UN',
          custo_medio: '0.00',
          estoque_minimo: '0.00',
          estoque_maximo: '',
          fornecedor_id: '',
          ativo: true,
        })
      }
    }
  }, [open, material, reset])

  const onSubmit = async (data: MaterialForm) => {
    const payload = {
      nome: data.nome,
      descricao: data.descricao || null,
      categoria: data.categoria,
      unidade: data.unidade,
      custo_medio: data.custo_medio.replace(',', '.'),
      estoque_minimo: data.estoque_minimo.replace(',', '.'),
      estoque_maximo: data.estoque_maximo ? data.estoque_maximo.replace(',', '.') : null,
      fornecedor_id: data.fornecedor_id || null,
      ativo: data.ativo,
      ...(data.codigo ? { codigo: data.codigo } : {}),
    }

    let error
    if (isEdit) {
      ;({ error } = await supabase.from('materiais').update(payload).eq('id', material!.id))
    } else {
      ;({ error } = await supabase.from('materiais').insert(payload))
    }

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message })
      return
    }

    toast({
      variant: 'default',
      title: isEdit ? 'Material atualizado' : 'Material cadastrado',
      description: `${data.nome} salvo com sucesso.`,
    })
    onSaved()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">{isEdit ? 'Editar Material / Insumo' : 'Novo Material / Insumo'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isEdit && (
                <div className="space-y-1">
                  <Label htmlFor="codigo">Código do Material</Label>
                  <Input id="codigo" {...register('codigo')} disabled className="bg-muted" />
                </div>
              )}

              <div className={cn('space-y-1', !isEdit && 'md:col-span-2')}>
                <Label htmlFor="nome">Nome do Material / Insumo *</Label>
                <Input id="nome" {...register('nome')} placeholder="Ex: Lona Frontlight 440g Fosca" />
                {errors.nome && <p className="text-destructive text-xs">{errors.nome.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="categoria">Categoria *</Label>
                <select
                  id="categoria"
                  {...register('categoria')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {Object.entries(categoriaLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="unidade">Unidade de Medida *</Label>
                <select
                  id="unidade"
                  {...register('unidade')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="M2">M² (Metro quadrado)</option>
                  <option value="M">M (Metro linear)</option>
                  <option value="UN">UN (Unidade)</option>
                  <option value="L">L (Litro)</option>
                  <option value="ML">ML (Mililitro)</option>
                  <option value="KG">KG (Quilograma)</option>
                  <option value="G">G (Grama)</option>
                  <option value="RL">RL (Rolo)</option>
                  <option value="CX">CX (Caixa)</option>
                  <option value="FLS">FLS (Folha)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="custo_medio">Custo Médio Unitário (R$) *</Label>
                <Input id="custo_medio" {...register('custo_medio')} placeholder="0.00" />
                {errors.custo_medio && <p className="text-destructive text-xs">{errors.custo_medio.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="fornecedor_id">Fornecedor Padrão</Label>
                <select
                  id="fornecedor_id"
                  {...register('fornecedor_id')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Nenhum fornecedor vinculado</option>
                  {fornecedores.map((f) => (
                    <option key={f.id} value={f.id}>{f.nome}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="estoque_minimo">Estoque Mínimo (Ponto de Pedido) *</Label>
                <Input id="estoque_minimo" {...register('estoque_minimo')} placeholder="0.00" />
                {errors.estoque_minimo && <p className="text-destructive text-xs">{errors.estoque_minimo.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="estoque_maximo">Estoque Máximo</Label>
                <Input id="estoque_maximo" {...register('estoque_maximo')} placeholder="Opcional" />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="descricao">Descrição / Especificações Técnicas</Label>
              <textarea
                id="descricao"
                {...register('descricao')}
                rows={3}
                placeholder="Ex: Largura de 1.60m, gramatura 440g/m², acabamento fosco, durabilidade externa 2 anos..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" id="ativo" {...register('ativo')} className="h-4 w-4 rounded border-gray-300 text-primary" />
              <Label htmlFor="ativo" className="cursor-pointer">Material Ativo no Catálogo</Label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Salvar Alterações' : 'Cadastrar Material'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function MateriaisPage() {
  const { toast } = useToast()
  const [materiais, setMateriais] = useState<Material[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [categoriaFilter, setCategoriaFilter] = useState<MaterialCategoria | ''>('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected] = useState<Material | null>(null)

  const fetchFornecedores = async () => {
    const { data } = await supabase.from('fornecedores').select('*').is('deleted_at', null).order('nome')
    if (data) setFornecedores(data as Fornecedor[])
  }

  const fetchMateriais = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('materiais')
      .select('*, fornecedores(nome)', { count: 'exact' })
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
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      setMateriais((data as Material[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [page, search, categoriaFilter, toast])

  useEffect(() => {
    fetchFornecedores()
  }, [])

  useEffect(() => {
    fetchMateriais()
  }, [fetchMateriais])

  const handleDelete = async (m: Material) => {
    if (!confirm(`Deseja desativar o material "${m.nome}"?`)) return
    const { error } = await supabase.from('materiais').update({ ativo: false }).eq('id', m.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      toast({ title: 'Material desativado com sucesso.' })
      fetchMateriais()
    }
  }

  const handleToggleAtivo = async (m: Material) => {
    const { error } = await supabase.from('materiais').update({ ativo: !m.ativo }).eq('id', m.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      fetchMateriais()
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Materiais & Insumos</h1>
          <p className="text-muted-foreground text-sm">{total} item(ns) cadastrado(s)</p>
        </div>
        <Button onClick={() => { setSelected(null); setModalOpen(true) }}>
          <Plus className="w-4 h-4" />
          Novo Material
        </Button>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por código ou nome do insumo..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <select
              value={categoriaFilter}
              onChange={(e) => { setCategoriaFilter(e.target.value as MaterialCategoria | ''); setPage(0) }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todas as categorias</option>
              {Object.entries(categoriaLabels).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
            <Button variant="outline" size="icon" onClick={fetchMateriais} title="Atualizar">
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
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Código / Material</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Categoria</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Custo Médio</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Estoque Atual</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Disponível</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse rounded" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : materiais.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Package className="w-10 h-10 text-muted-foreground/40" />
                      <p>Nenhum material encontrado</p>
                      <Button size="sm" onClick={() => { setSelected(null); setModalOpen(true) }}>
                        Cadastrar primeiro material
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                materiais.map((m) => {
                  const atual = Number(m.estoque_atual || 0)
                  const minimo = Number(m.estoque_minimo || 0)
                  const reservado = Number(m.estoque_reservado || 0)
                  const disponivel = atual - reservado
                  const estoqueBaixo = atual <= minimo

                  return (
                    <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            'w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0',
                            estoqueBaixo ? 'bg-amber-100 text-amber-800' : 'bg-purple-100 text-purple-700'
                          )}>
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-mono text-xs text-muted-foreground">{m.codigo}</span>
                            <p className="font-medium text-foreground leading-tight">{m.nome}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted">
                          {categoriaLabels[m.categoria] || m.categoria}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatCurrency(m.custo_medio)} <span className="text-xs text-muted-foreground">/{m.unidade}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {estoqueBaixo && (
                            <span title="Estoque abaixo ou igual ao mínimo!">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            </span>
                          )}
                          <span className={cn('font-semibold', estoqueBaixo && 'text-amber-600 dark:text-amber-400')}>
                            {formatNumber(atual)} {m.unidade}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground block">
                          Mín: {formatNumber(minimo)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right hidden lg:table-cell">
                        <span className={cn('font-medium', disponivel <= 0 ? 'text-destructive' : 'text-foreground')}>
                          {formatNumber(disponivel)} {m.unidade}
                        </span>
                        {reservado > 0 && (
                          <span className="text-[11px] text-muted-foreground block">
                            (Res: {formatNumber(reservado)})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          m.ativo ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        )}>
                          {m.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title={m.ativo ? 'Desativar' : 'Ativar'}
                            onClick={() => handleToggleAtivo(m)}
                          >
                            {m.ativo ? (
                              <XCircle className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar"
                            onClick={() => { setSelected(m); setModalOpen(true) }}
                          >
                            <Edit2 className="w-4 h-4 text-muted-foreground" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Desativar"
                            onClick={() => handleDelete(m)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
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

      <MaterialModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null) }}
        material={selected}
        fornecedores={fornecedores}
        onSaved={fetchMateriais}
      />
    </div>
  )
}
