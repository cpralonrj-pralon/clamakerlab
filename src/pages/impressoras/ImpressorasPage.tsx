import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Edit2, Trash2, Printer,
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
import type { Impressora } from '@/types/database'

const impressoraSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(100),
  modelo: z.string().max(100).optional().nullable(),
  fabricante: z.string().max(100).optional().nullable(),
  numero_serie: z.string().max(100).optional().nullable(),
  largura_max_mm: z.string().refine((val) => !val || (!isNaN(Number(val)) && Number(val) > 0), {
    message: 'Largura máxima deve ser um número positivo em mm',
  }).optional().nullable(),
  resolucao_dpi: z.string().max(50).optional().nullable(),
  capacidade_diaria_m2: z.string().refine((val) => !val || (!isNaN(Number(val)) && Number(val) >= 0), {
    message: 'Capacidade diária deve ser um número positivo',
  }).optional().nullable(),
  custo_por_m2: z.string().refine((val) => !isNaN(Number(val.replace(',', '.'))) && Number(val.replace(',', '.')) >= 0, {
    message: 'Custo por m² deve ser um número positivo',
  }),
  ativa: z.boolean().default(true),
  observacoes: z.string().max(500).optional().nullable(),
})

type ImpressoraForm = z.infer<typeof impressoraSchema>

const PAGE_SIZE = 10

interface ImpressoraModalProps {
  open: boolean
  onClose: () => void
  impressora?: Impressora | null
  onSaved: () => void
}

function ImpressoraModal({ open, onClose, impressora, onSaved }: ImpressoraModalProps) {
  const { toast } = useToast()
  const isEdit = !!impressora

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ImpressoraForm>({
    resolver: zodResolver(impressoraSchema),
    defaultValues: {
      nome: '',
      custo_por_m2: '0.00',
      capacidade_diaria_m2: '',
      largura_max_mm: '',
      ativa: true,
    },
  })

  useEffect(() => {
    if (open) {
      if (impressora) {
        reset({
          nome: impressora.nome,
          modelo: impressora.modelo,
          fabricante: impressora.fabricante,
          numero_serie: impressora.numero_serie,
          largura_max_mm: impressora.largura_max_mm ? impressora.largura_max_mm.toString() : '',
          resolucao_dpi: impressora.resolucao_dpi,
          capacidade_diaria_m2: impressora.capacidade_diaria_m2 ? impressora.capacidade_diaria_m2.toString() : '',
          custo_por_m2: impressora.custo_por_m2 ? impressora.custo_por_m2.toString() : '0.00',
          ativa: impressora.ativa,
          observacoes: impressora.observacoes,
        })
      } else {
        reset({
          nome: '',
          modelo: '',
          fabricante: '',
          numero_serie: '',
          largura_max_mm: '',
          resolucao_dpi: '',
          capacidade_diaria_m2: '',
          custo_por_m2: '0.00',
          ativa: true,
          observacoes: '',
        })
      }
    }
  }, [open, impressora, reset])

  const onSubmit = async (data: ImpressoraForm) => {
    const payload = {
      nome: data.nome,
      modelo: data.modelo || null,
      fabricante: data.fabricante || null,
      numero_serie: data.numero_serie || null,
      largura_max_mm: data.largura_max_mm ? Number(data.largura_max_mm) : null,
      resolucao_dpi: data.resolucao_dpi || null,
      capacidade_diaria_m2: data.capacidade_diaria_m2 ? data.capacidade_diaria_m2.replace(',', '.') : null,
      custo_por_m2: data.custo_por_m2.replace(',', '.'),
      ativa: data.ativa,
      observacoes: data.observacoes || null,
    }

    let error
    if (isEdit) {
      ;({ error } = await supabase.from('impressoras').update(payload).eq('id', impressora!.id))
    } else {
      ;({ error } = await supabase.from('impressoras').insert(payload))
    }

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message })
      return
    }

    toast({
      variant: 'default',
      title: isEdit ? 'Equipamento atualizado' : 'Equipamento cadastrado',
      description: `${data.nome} salvo com sucesso.`,
    })
    onSaved()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">{isEdit ? 'Editar Equipamento' : 'Novo Equipamento'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1">
                <Label htmlFor="nome">Identificação / Nome do Equipamento *</Label>
                <Input id="nome" {...register('nome')} placeholder="Ex: Impressora Solvente 3.20m" />
                {errors.nome && <p className="text-destructive text-xs">{errors.nome.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="fabricante">Fabricante</Label>
                <Input id="fabricante" {...register('fabricante')} placeholder="Ex: Roland, Mimaki, HP" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="modelo">Modelo</Label>
                <Input id="modelo" {...register('modelo')} placeholder="Ex: TrueVIS SG3-540" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="largura_max_mm">Largura Máx. de Mídia (mm)</Label>
                <Input id="largura_max_mm" {...register('largura_max_mm')} placeholder="Ex: 1600 ou 3200" />
                {errors.largura_max_mm && <p className="text-destructive text-xs">{errors.largura_max_mm.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="resolucao_dpi">Resolução</Label>
                <Input id="resolucao_dpi" {...register('resolucao_dpi')} placeholder="Ex: 1200x1200 dpi" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="capacidade_diaria_m2">Capacidade Diária (m²/dia)</Label>
                <Input id="capacidade_diaria_m2" {...register('capacidade_diaria_m2')} placeholder="Ex: 150.00" />
                {errors.capacidade_diaria_m2 && <p className="text-destructive text-xs">{errors.capacidade_diaria_m2.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="custo_por_m2">Custo Operacional por m² (R$) *</Label>
                <Input id="custo_por_m2" {...register('custo_por_m2')} placeholder="0.00" />
                {errors.custo_por_m2 && <p className="text-destructive text-xs">{errors.custo_por_m2.message}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="observacoes">Observações Técnicas</Label>
              <textarea
                id="observacoes"
                {...register('observacoes')}
                rows={3}
                placeholder="Cabeças instaladas, perfil de cor recomendado, observações de manutenção..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" id="ativa" {...register('ativa')} className="h-4 w-4 rounded border-gray-300 text-primary" />
              <Label htmlFor="ativa" className="cursor-pointer">Equipamento Ativo para Produção</Label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Salvar Alterações' : 'Cadastrar Equipamento'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ImpressorasPage() {
  const { toast } = useToast()
  const [impressoras, setImpressoras] = useState<Impressora[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected] = useState<Impressora | null>(null)

  const fetchImpressoras = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('impressoras')
      .select('*', { count: 'exact' })
      .order('nome')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (search.trim()) {
      query = query.or(`nome.ilike.%${search}%,modelo.ilike.%${search}%,fabricante.ilike.%${search}%`)
    }

    const { data, count, error } = await query

    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      setImpressoras((data as Impressora[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [page, search, toast])

  useEffect(() => {
    fetchImpressoras()
  }, [fetchImpressoras])

  const handleToggleAtiva = async (imp: Impressora) => {
    const { error } = await supabase.from('impressoras').update({ ativa: !imp.ativa }).eq('id', imp.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      fetchImpressoras()
    }
  }

  const handleDelete = async (imp: Impressora) => {
    if (!confirm(`Deseja desativar o equipamento "${imp.nome}"?`)) return
    const { error } = await supabase.from('impressoras').update({ ativa: false }).eq('id', imp.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      toast({ title: 'Equipamento desativado com sucesso.' })
      fetchImpressoras()
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Impressoras & Equipamentos</h1>
          <p className="text-muted-foreground text-sm">{total} equipamento(s) cadastrado(s)</p>
        </div>
        <Button onClick={() => { setSelected(null); setModalOpen(true) }}>
          <Plus className="w-4 h-4" />
          Novo Equipamento
        </Button>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, fabricante ou modelo..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <Button variant="outline" size="icon" onClick={fetchImpressoras} title="Atualizar">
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
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Equipamento</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Modelo / Fabricante</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Largura Máx.</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Capacidade Diária</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Custo Operacional</th>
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
              ) : impressoras.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Printer className="w-10 h-10 text-muted-foreground/40" />
                      <p>Nenhuma impressora ou equipamento cadastrado</p>
                      <Button size="sm" onClick={() => { setSelected(null); setModalOpen(true) }}>
                        Cadastrar primeiro equipamento
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                impressoras.map((imp) => (
                  <tr key={imp.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold shrink-0">
                          <Printer className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground leading-tight">{imp.nome}</p>
                          {imp.resolucao_dpi && (
                            <span className="text-xs text-muted-foreground">{imp.resolucao_dpi}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                      {imp.fabricante ? `${imp.fabricante} ${imp.modelo || ''}` : imp.modelo || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {imp.largura_max_mm ? `${imp.largura_max_mm} mm` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right hidden lg:table-cell">
                      {imp.capacidade_diaria_m2 ? `${formatNumber(imp.capacidade_diaria_m2)} m²/dia` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {formatCurrency(imp.custo_por_m2)} <span className="text-xs text-muted-foreground font-normal">/m²</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                        imp.ativa ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      )}>
                        {imp.ativa ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title={imp.ativa ? 'Desativar' : 'Ativar'}
                          onClick={() => handleToggleAtiva(imp)}
                        >
                          {imp.ativa ? (
                            <XCircle className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          onClick={() => { setSelected(imp); setModalOpen(true) }}
                        >
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Desativar"
                          onClick={() => handleDelete(imp)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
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

      <ImpressoraModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null) }}
        impressora={selected}
        onSaved={fetchImpressoras}
      />
    </div>
  )
}
