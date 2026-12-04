import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Search, Filter, Edit2, Trash2, Eye, UserCheck, UserX, Phone, Mail,
  Building2, User, ChevronLeft, ChevronRight, RefreshCw, TrendingUp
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Cliente, ClienteStatus, PessoaTipo } from '@/types/database'

// ─── Schema de validação ──────────────────────────────────────────────────────
const clienteSchema = z.object({
  tipo: z.enum(['PF', 'PJ'] as const),
  nome: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(200),
  razao_social: z.string().max(200).optional().nullable(),
  cpf_cnpj: z.string().max(20).optional().nullable(),
  ie: z.string().max(30).optional().nullable(),
  email: z.string().email('E-mail inválido').optional().nullable().or(z.literal('')),
  telefone: z.string().max(20).optional().nullable(),
  celular: z.string().max(20).optional().nullable(),
  cep: z.string().max(10).optional().nullable(),
  logradouro: z.string().max(200).optional().nullable(),
  numero: z.string().max(10).optional().nullable(),
  complemento: z.string().max(100).optional().nullable(),
  bairro: z.string().max(100).optional().nullable(),
  cidade: z.string().max(100).optional().nullable(),
  uf: z.string().max(2).optional().nullable(),
  status: z.enum(['ATIVO', 'INATIVO', 'BLOQUEADO'] as const),
  observacoes: z.string().max(1000).optional().nullable(),
})

type ClienteForm = z.infer<typeof clienteSchema>

const PAGE_SIZE = 10

// ─── Badge de status ──────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: ClienteStatus }) {
  const map = {
    ATIVO: 'bg-green-100 text-green-800',
    INATIVO: 'bg-gray-100 text-gray-800',
    BLOQUEADO: 'bg-red-100 text-red-800',
  }
  const labels = { ATIVO: 'Ativo', INATIVO: 'Inativo', BLOQUEADO: 'Bloqueado' }
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', map[status])}>
      {labels[status]}
    </span>
  )
}

// ─── Modal de formulário ──────────────────────────────────────────────────────
interface ClienteModalProps {
  open: boolean
  onClose: () => void
  cliente?: Cliente | null
  onSaved: () => void
}

function ClienteModal({ open, onClose, cliente, onSaved }: ClienteModalProps) {
  const { toast } = useToast()
  const isEdit = !!cliente

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ClienteForm>({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      tipo: 'PJ',
      status: 'ATIVO',
      nome: '',
    },
  })

  const tipo = watch('tipo')

  useEffect(() => {
    if (open) {
      if (cliente) {
        reset({
          tipo: cliente.tipo,
          nome: cliente.nome,
          razao_social: cliente.razao_social,
          cpf_cnpj: cliente.cpf_cnpj,
          ie: cliente.ie,
          email: cliente.email,
          telefone: cliente.telefone,
          celular: cliente.celular,
          cep: cliente.cep,
          logradouro: cliente.logradouro,
          numero: cliente.numero,
          complemento: cliente.complemento,
          bairro: cliente.bairro,
          cidade: cliente.cidade,
          uf: cliente.uf,
          status: cliente.status,
          observacoes: cliente.observacoes,
        })
      } else {
        reset({ tipo: 'PJ', status: 'ATIVO', nome: '' })
      }
    }
  }, [open, cliente, reset])

  // Busca CEP automaticamente
  const handleCepBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, '')
    if (cep.length !== 8) return
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const data = await res.json()
      if (!data.erro) {
        setValue('logradouro', data.logradouro)
        setValue('bairro', data.bairro)
        setValue('cidade', data.localidade)
        setValue('uf', data.uf)
      }
    } catch {}
  }

  const onSubmit = async (data: ClienteForm) => {
    const payload = {
      ...data,
      email: data.email || null,
      razao_social: data.razao_social || null,
      cpf_cnpj: data.cpf_cnpj || null,
      ie: data.ie || null,
      telefone: data.telefone || null,
      celular: data.celular || null,
      cep: data.cep || null,
      logradouro: data.logradouro || null,
      numero: data.numero || null,
      complemento: data.complemento || null,
      bairro: data.bairro || null,
      cidade: data.cidade || null,
      uf: data.uf || null,
      observacoes: data.observacoes || null,
    }

    let error
    if (isEdit) {
      ;({ error } = await supabase
        .from('clientes')
        .update(payload)
        .eq('id', cliente!.id))
    } else {
      ;({ error } = await supabase.from('clientes').insert(payload))
    }

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao salvar', description: error.message })
      return
    }

    toast({
      variant: 'default',
      title: isEdit ? 'Cliente atualizado' : 'Cliente cadastrado',
      description: `${data.nome} foi salvo com sucesso.`,
    })
    onSaved()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">{isEdit ? 'Editar Cliente' : 'Novo Cliente'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-6">
            {/* Tipo de pessoa */}
            <div className="grid grid-cols-2 gap-3">
              {(['PJ', 'PF'] as PessoaTipo[]).map((t) => (
                <label
                  key={t}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors',
                    tipo === t ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                  )}
                >
                  <input type="radio" value={t} {...register('tipo')} className="sr-only" />
                  {t === 'PJ' ? <Building2 className="w-5 h-5 text-primary" /> : <User className="w-5 h-5 text-primary" />}
                  <span className="font-medium text-sm">
                    {t === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}
                  </span>
                </label>
              ))}
            </div>

            {/* Dados principais */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1">
                <Label htmlFor="nome">Nome / Razão Social *</Label>
                <Input id="nome" {...register('nome')} placeholder={tipo === 'PJ' ? 'Nome da empresa' : 'Nome completo'} />
                {errors.nome && <p className="text-destructive text-xs">{errors.nome.message}</p>}
              </div>

              {tipo === 'PJ' && (
                <div className="space-y-1">
                  <Label htmlFor="razao_social">Nome Fantasia</Label>
                  <Input id="razao_social" {...register('razao_social')} placeholder="Nome fantasia" />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="cpf_cnpj">{tipo === 'PJ' ? 'CNPJ' : 'CPF'}</Label>
                <Input id="cpf_cnpj" {...register('cpf_cnpj')} placeholder={tipo === 'PJ' ? '00.000.000/0001-00' : '000.000.000-00'} />
              </div>

              {tipo === 'PJ' && (
                <div className="space-y-1">
                  <Label htmlFor="ie">Inscrição Estadual</Label>
                  <Input id="ie" {...register('ie')} placeholder="IE" />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" {...register('email')} placeholder="email@empresa.com" />
                {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="telefone">Telefone</Label>
                <Input id="telefone" {...register('telefone')} placeholder="(00) 0000-0000" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="celular">Celular / WhatsApp</Label>
                <Input id="celular" {...register('celular')} placeholder="(00) 00000-0000" />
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
                  <option value="BLOQUEADO">Bloqueado</option>
                </select>
              </div>
            </div>

            {/* Endereço */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Endereço</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="cep">CEP</Label>
                  <Input
                    id="cep"
                    {...register('cep')}
                    placeholder="00000-000"
                    onBlur={handleCepBlur}
                    maxLength={9}
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <Label htmlFor="logradouro">Logradouro</Label>
                  <Input id="logradouro" {...register('logradouro')} placeholder="Rua, Avenida..." />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="numero">Número</Label>
                  <Input id="numero" {...register('numero')} placeholder="Nº" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="complemento">Complemento</Label>
                  <Input id="complemento" {...register('complemento')} placeholder="Sala, Bloco..." />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bairro">Bairro</Label>
                  <Input id="bairro" {...register('bairro')} placeholder="Bairro" />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <Label htmlFor="cidade">Cidade</Label>
                  <Input id="cidade" {...register('cidade')} placeholder="Cidade" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="uf">UF</Label>
                  <Input id="uf" {...register('uf')} placeholder="SP" maxLength={2} className="uppercase" />
                </div>
              </div>
            </div>

            {/* Observações */}
            <div className="space-y-1">
              <Label htmlFor="observacoes">Observações</Label>
              <textarea
                id="observacoes"
                {...register('observacoes')}
                rows={3}
                placeholder="Informações adicionais..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting}>
              {isEdit ? 'Salvar Alterações' : 'Cadastrar Cliente'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function ClientesPage() {
  const { toast } = useToast()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClienteStatus | ''>('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [selected, setSelected] = useState<Cliente | null>(null)

  const fetchClientes = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('clientes')
      .select('*', { count: 'exact' })
      .is('deleted_at', null)
      .order('nome')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)

    if (search.trim()) {
      query = query.or(`nome.ilike.%${search}%,cpf_cnpj.ilike.%${search}%,email.ilike.%${search}%`)
    }
    if (statusFilter) {
      query = query.eq('status', statusFilter)
    }

    const { data, count, error } = await query

    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      setClientes(data as Cliente[])
      setTotal(count ?? 0)
    }
    setLoading(false)
  }, [page, search, statusFilter, toast])

  useEffect(() => { fetchClientes() }, [fetchClientes])

  const handleDelete = async (cliente: Cliente) => {
    if (!confirm(`Deseja realmente excluir o cliente "${cliente.nome}"?`)) return

    const { error } = await supabase
      .from('clientes')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', cliente.id)

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao excluir', description: error.message })
    } else {
      toast({ title: 'Cliente excluído', description: `${cliente.nome} foi removido.` })
      fetchClientes()
    }
  }

  const handleStatusChange = async (cliente: Cliente, novoStatus: ClienteStatus) => {
    const { error } = await supabase
      .from('clientes')
      .update({ status: novoStatus })
      .eq('id', cliente.id)

    if (error) {
      toast({ variant: 'destructive', title: 'Erro', description: error.message })
    } else {
      toast({ title: 'Status atualizado' })
      fetchClientes()
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Clientes</h1>
          <p className="text-muted-foreground text-sm">{total} cliente(s) cadastrado(s)</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/vendas/clientes">
            <Button
              variant="outline"
              className="border-orange-200 text-orange-600 hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-400 font-semibold gap-1.5"
            >
              <TrendingUp className="w-4 h-4" />
              Acompanhamento Dia / Mês
            </Button>
          </Link>
          <Button onClick={() => { setSelected(null); setModalOpen(true) }}>
            <Plus className="w-4 h-4" />
            Novo Cliente
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, CPF/CNPJ ou e-mail..."
                className="pl-9"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as ClienteStatus | ''); setPage(0) }}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todos os status</option>
              <option value="ATIVO">Ativo</option>
              <option value="INATIVO">Inativo</option>
              <option value="BLOQUEADO">Bloqueado</option>
            </select>
            <Button variant="outline" size="icon" onClick={fetchClientes} title="Atualizar">
              <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Cliente</th>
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
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="w-10 h-10 text-muted-foreground/40" />
                      <p>Nenhum cliente encontrado</p>
                      <Button size="sm" onClick={() => { setSelected(null); setModalOpen(true) }}>
                        Cadastrar primeiro cliente
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                clientes.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xs font-bold shrink-0">
                          {c.tipo === 'PJ' ? <Building2 className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-medium text-foreground leading-tight">{c.nome}</p>
                          {c.cpf_cnpj && (
                            <p className="text-xs text-muted-foreground">{c.cpf_cnpj}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {c.email && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Mail className="w-3 h-3" />
                            <span className="text-xs">{c.email}</span>
                          </div>
                        )}
                        {c.celular && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Phone className="w-3 h-3" />
                            <span className="text-xs">{c.celular}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell">
                      {c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ''}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden xl:table-cell">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost" size="icon"
                          title={c.status === 'ATIVO' ? 'Desativar' : 'Ativar'}
                          onClick={() => handleStatusChange(c, c.status === 'ATIVO' ? 'INATIVO' : 'ATIVO')}
                        >
                          {c.status === 'ATIVO'
                            ? <UserX className="w-4 h-4 text-muted-foreground" />
                            : <UserCheck className="w-4 h-4 text-muted-foreground" />}
                        </Button>
                        <Button
                          variant="ghost" size="icon" title="Editar"
                          onClick={() => { setSelected(c); setModalOpen(true) }}
                        >
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" title="Excluir"
                          onClick={() => handleDelete(c)}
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

        {/* Paginação */}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Mostrando {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} de {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline" size="icon"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium">
                {page + 1} / {totalPages}
              </span>
              <Button
                variant="outline" size="icon"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ClienteModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelected(null) }}
        cliente={selected}
        onSaved={fetchClientes}
      />
    </div>
  )
}

// Fix missing import
function Users({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
}
