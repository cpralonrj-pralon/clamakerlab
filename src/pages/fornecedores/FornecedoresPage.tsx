import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Search, Edit2, Trash2, CheckCircle2, XCircle, Phone, Mail,
  Truck, ChevronLeft, ChevronRight, RefreshCw, User
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import type { Fornecedor, FornecedorStatus } from '@/types/database'

const fornecedorSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(200),
  razao_social: z.string().max(200).optional().nullable(),
  cnpj: z.string().max(20).optional().nullable(),
  email: z.string().email('E-mail inválido').optional().nullable().or(z.literal('')),
  telefone: z.string().max(20).optional().nullable(),
  contato_nome: z.string().max(100).optional().nullable(),
  cep: z.string().max(10).optional().nullable(),
  logradouro: z.string().max(200).optional().nullable(),
  numero: z.string().max(10).optional().nullable(),
  cidade: z.string().max(100).optional().nullable(),
  uf: z.string().max(2).optional().nullable(),
  status: z.enum(['ATIVO', 'INATIVO'] as const),
  observacoes: z.string().max(1000).optional().nullable(),
})

type FornecedorForm = z.infer<typeof fornecedorSchema>

const PAGE_SIZE = 10

function StatusBadge({ status }: { status: FornecedorStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
        status === 'ATIVO' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
      )}
    >
      {status === 'ATIVO' ? 'Ativo' : 'Inativo'}
    </span>
  )
}

interface FornecedorModalProps {
  open: boolean
  onClose: () => void
  fornecedor?: Fornecedor | null
  onSaved: () => void
}

function FornecedorModal({ open, onClose, fornecedor, onSaved }: FornecedorModalProps) {
  const { toast } = useToast()
  const isEdit = !!fornecedor

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FornecedorForm>({
    resolver: zodResolver(fornecedorSchema),
    defaultValues: { status: 'ATIVO', nome: '' },
  })

  useEffect(() => {
    if (open) {
      if (fornecedor) {
        reset({
          nome: fornecedor.nome,
          razao_social: fornecedor.razao_social,
          cnpj: fornecedor.cnpj,
          email: fornecedor.email,
          telefone: fornecedor.telefone,
          contato_nome: fornecedor.contato_nome,
          cep: fornecedor.cep,
          logradouro: fornecedor.logradouro,
          numero: fornecedor.numero,
          cidade: fornecedor.cidade,
          uf: fornecedor.uf,
          status: fornecedor.status,
          observacoes: fornecedor.observacoes,
        })
      } else {
        reset({ status: 'ATIVO', nome: '' })
      }
    }
  }, [open, fornecedor, reset])

  const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, '')
    if (cep.length !== 8) return
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const data = await res.json()
      if (!data.erro) {
        setValue('logradouro', data.logradouro)
        setValue('cidade', data.localidade)
        setValue('uf', data.uf)
      }
    } catch {}
  }

  const onSubmit = async (data: FornecedorForm) => {
    const payload = {
      ...data,
      email: data.email || null,
      razao_social: data.razao_social || null,
      cnpj: data.cnpj || null,
      telefone: data.telefone || null,
      contato_nome: data.contato_nome || null,
      cep: data.cep || null,
      logradouro: data.logradouro || null,
      numero: data.numero || null,
      cidade: data.cidade || null,
      uf: data.uf || null,
      observacoes: data.observacoes || null,
    }

    let error
    if (isEdit) {
      ;({ error } = await supabase.from('fornecedores').update(payload).eq('id', fornecedor!.id))
    } else {
      ;({ error } = await supabase.from('fornecedores').insert(payload))
    }

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message })
      return
    }

    toast({
      variant: 'default',
      title: isEdit ? 'Fornecedor atualizado' : 'Fornecedor cadastrado',
      description: `${data.nome} foi salvo com sucesso.`,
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
          <h2 className="text-lg font-semibold">{isEdit ? 'Editar Fornecedor' : 'Novo Fornecedor'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1">
                <Label htmlFor="nome">Nome Fantasia / Identificação *</Label>
                <Input id="nome" {...register('nome')} placeholder="Ex: Distribuidora de Vinil Silva" />
                {errors.nome && <p className="text-destructive text-xs">{errors.nome.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="razao_social">Razão Social</Label>
                <Input id="razao_social" {...register('razao_social')} placeholder="Razão social completa" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cnpj">CNPJ</Label>
                <Input id="cnpj" {...register('cnpj')} placeholder="00.000.000/0001-00" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="contato_nome">Nome do Contato</Label>
                <Input id="contato_nome" {...register('contato_nome')} placeholder="Ex: Roberto Vendas" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="telefone">Telefone / WhatsApp</Label>
                <Input id="telefone" {...register('telefone')} placeholder="(00) 00000-0000" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" {...register('email')} placeholder="comercial@fornecedor.com" />
                {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  {...register('status')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ATIVO">Ativo</option>
                  <option value="INATIVO">Inativo</option>
                </select>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground my-2 uppercase tracking-wider">Endereço</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="cep">CEP</Label>
                  <Input id="cep" {...register('cep')} placeholder="00000-000" onBlur={handleCepBlur} />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <Label htmlFor="logradouro">Logradouro</Label>
                  <Input id="logradouro" {...register('logradouro')} placeholder="Rua, Av..." />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="numero">Número</Label>
                  <Input id="numero" {...register('numero')} placeholder="Nº" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cidade">Cidade</Label>
                  <Input id="cidade" {...register('cidade')} placeholder="Cidade" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="uf">UF</Label>
                  <Input id="uf" {...register('uf')} placeholder="SP" maxLength={2} className="uppercase" />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="observacoes">Observações</Label>
              <textarea
                id="observacoes"
                {...register('observacoes')}
                rows={3}
                placeholder="Prazos de entrega, condições comerciais..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Salvar Alterações' : 'Cadastrar Fornecedor'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function FornecedoresPage() {
  const { toast } = useToast()
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<FornecedorStatus | ''>('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected] = useState<Fornecedor | null>(null)

  const fetchFornecedores = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('fornecedores')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('nome')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (search.trim()) {
      query = query.or(`nome.ilike.%${search}%,cnpj.ilike.%${search}%,email.ilike.%${search}%`)
    }
    if (statusFilter) {
      query = query.eq('status', statusFilter)
    }

    const { data, count, error } = await query

    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      setFornecedores((data as Fornecedor[]) ?? [])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [page, search, statusFilter, toast])

  useEffect(() => {
    fetchFornecedores()
  }, [fetchFornecedores])

  const handleDelete = async (f: Fornecedor) => {
    if (!confirm(`Deseja realmente excluir o fornecedor "${f.nome}"?`)) return
    const { error } = await supabase
      .from('fornecedores')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', f.id)

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao excluir', description: error.message })
    } else {
      toast({ title: 'Fornecedor excluído', description: `${f.nome} foi removido.` })
      fetchFornecedores()
    }
  }

  const handleStatusChange = async (f: Fornecedor, novoStatus: FornecedorStatus) => {
    const { error } = await supabase.from('fornecedores').update({ status: novoStatus }).eq('id', f.id)
    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      fetchFornecedores()
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Fornecedores</h1>
          <p className="text-muted-foreground text-sm">{total} fornecedor(es) cadastrado(s)</p>
        </div>
        <Button onClick={() => { setSelected(null); setModalOpen(true) }}>
          <Plus className="w-4 h-4" />
          Novo Fornecedor
        </Button>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, CNPJ ou e-mail..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as FornecedorStatus | ''); setPage(0) }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todos os status</option>
              <option value="ATIVO">Ativo</option>
              <option value="INATIVO">Inativo</option>
            </select>
            <Button variant="outline" size="icon" onClick={fetchFornecedores} title="Atualizar">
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
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fornecedor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Contato</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Cidade</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden xl:table-cell">Cadastro</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted animate-pulse rounded" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : fornecedores.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Truck className="w-10 h-10 text-muted-foreground/40" />
                      <p>Nenhum fornecedor encontrado</p>
                      <Button size="sm" onClick={() => { setSelected(null); setModalOpen(true) }}>
                        Cadastrar primeiro fornecedor
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                fornecedores.map((f) => (
                  <tr key={f.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold shrink-0">
                          <Truck className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground leading-tight">{f.nome}</p>
                          {f.cnpj && <p className="text-xs text-muted-foreground">{f.cnpj}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {f.contato_nome && (
                          <div className="flex items-center gap-1.5 text-foreground font-medium text-xs">
                            <User className="w-3 h-3 text-muted-foreground" />
                            <span>{f.contato_nome}</span>
                          </div>
                        )}
                        {f.email && (
                          <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                            <Mail className="w-3 h-3" />
                            <span>{f.email}</span>
                          </div>
                        )}
                        {f.telefone && (
                          <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                            <Phone className="w-3 h-3" />
                            <span>{f.telefone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">
                      {f.cidade ? `${f.cidade}${f.uf ? `/${f.uf}` : ''}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden xl:table-cell">
                      {formatDate(f.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title={f.status === 'ATIVO' ? 'Desativar' : 'Ativar'}
                          onClick={() => handleStatusChange(f, f.status === 'ATIVO' ? 'INATIVO' : 'ATIVO')}
                        >
                          {f.status === 'ATIVO' ? (
                            <XCircle className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Editar"
                          onClick={() => { setSelected(f); setModalOpen(true) }}
                        >
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Excluir"
                          onClick={() => handleDelete(f)}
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

      <FornecedorModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null) }}
        fornecedor={selected}
        onSaved={fetchFornecedores}
      />
    </div>
  )
}
