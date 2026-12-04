import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Material, MovimentacaoTipo } from '@/types/database'

const movimentacaoSchema = z.object({
  material_id: z.string().min(1, 'Selecione o material'),
  tipo: z.enum(['ENTRADA', 'SAIDA', 'RESERVA', 'CONSUMO', 'PERDA', 'AJUSTE', 'DEVOLUCAO'] as const),
  quantidade: z.string().refine((val) => {
    const n = Number(val.replace(',', '.'))
    return !isNaN(n) && n > 0
  }, { message: 'Quantidade deve ser maior que zero' }),
  custo_unitario: z.string().optional().refine((val) => {
    if (!val) return true
    const n = Number(val.replace(',', '.'))
    return !isNaN(n) && n >= 0
  }, { message: 'Custo unitário deve ser positivo' }),
  motivo: z.string().min(3, 'Informe uma justificativa com no mínimo 3 caracteres').max(300),
})

type MovimentacaoFormData = z.infer<typeof movimentacaoSchema>

interface MovimentacaoModalProps {
  open: boolean
  onClose: () => void
  materiais: Material[]
  onSuccess: () => void
  materialPreselecionado?: Material | null
}

const tipoLabels: Record<MovimentacaoTipo, { label: string; desc: string }> = {
  ENTRADA: { label: 'Entrada / Compra', desc: 'Aumenta saldo e recalcula custo médio ponderado' },
  SAIDA: { label: 'Saída Avulsa', desc: 'Baixa direta do estoque físico' },
  RESERVA: { label: 'Reserva para Produção', desc: 'Compromete saldo sem alterar físico' },
  CONSUMO: { label: 'Consumo Efetivo', desc: 'Baixa definitiva de insumo utilizado' },
  PERDA: { label: 'Perda / Desperdício', desc: 'Registro de erro de impressão ou refugo' },
  AJUSTE: { label: 'Ajuste de Inventário', desc: 'Adequação de contagem física' },
  DEVOLUCAO: { label: 'Devolução ao Estoque', desc: 'Retorno de material não utilizado' },
  ESTORNO: { label: 'Estorno', desc: 'Cancelamento rastreado de movimentação' },
}

export function MovimentacaoModal({
  open,
  onClose,
  materiais,
  onSuccess,
  materialPreselecionado,
}: MovimentacaoModalProps) {
  const { toast } = useToast()
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    materialPreselecionado?.id || ''
  )

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MovimentacaoFormData>({
    resolver: zodResolver(movimentacaoSchema),
    defaultValues: {
      material_id: materialPreselecionado?.id || '',
      tipo: 'ENTRADA',
      quantidade: '',
      custo_unitario: materialPreselecionado?.custo_medio?.toString() || '',
      motivo: '',
    },
  })

  const tipoSelecionado = watch('tipo')
  const materialAtual = materiais.find((m) => m.id === selectedMaterialId)

  const handleMaterialChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value
    setSelectedMaterialId(id)
    setValue('material_id', id)
    const mat = materiais.find((m) => m.id === id)
    if (mat) {
      setValue('custo_unitario', mat.custo_medio?.toString() || '0.00')
    }
  }

  const onSubmit = async (data: MovimentacaoFormData) => {
    if (!materialAtual) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Material não encontrado.' })
      return
    }

    const qtd = Number(data.quantidade.replace(',', '.'))
    const custo = data.custo_unitario ? Number(data.custo_unitario.replace(',', '.')) : null

    const saldoFisico = Number(materialAtual.estoque_atual || 0)
    const saldoReservado = Number(materialAtual.estoque_reservado || 0)
    const saldoDisponivel = saldoFisico - saldoReservado

    // Validação de saldo disponível antes do disparo
    if (['SAIDA', 'CONSUMO', 'PERDA'].includes(data.tipo)) {
      if (qtd > saldoDisponivel) {
        toast({
          variant: 'destructive',
          title: 'Saldo insuficiente',
          description: `Disponível para saída: ${saldoDisponivel} ${materialAtual.unidade}. Solicitado: ${qtd} ${materialAtual.unidade}.`,
        })
        return
      }
    }

    if (data.tipo === 'RESERVA' && qtd > saldoDisponivel) {
      toast({
        variant: 'destructive',
        title: 'Saldo insuficiente para reserva',
        description: `Disponível para reserva: ${saldoDisponivel} ${materialAtual.unidade}. Solicitado: ${qtd} ${materialAtual.unidade}.`,
      })
      return
    }

    // Executa procedure RPC no Supabase
    const { error: rpcError } = await supabase.rpc('registrar_movimentacao_estoque', {
      p_material_id: data.material_id,
      p_tipo: data.tipo,
      p_quantidade: qtd,
      p_custo_unitario: custo,
      p_motivo: data.motivo,
      p_referencia_tipo: 'MANUAL',
    })

    if (rpcError) {
      toast({
        variant: 'destructive',
        title: 'Falha ao registrar movimentação',
        description: rpcError.message,
      })
      return
    }

    toast({
      variant: 'default',
      title: 'Movimentação realizada com sucesso!',
      description: `${tipoLabels[data.tipo].label}: ${qtd} ${materialAtual.unidade} de ${materialAtual.nome}.`,
    })

    reset()
    onSuccess()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold">Nova Movimentação de Estoque</h2>
            <p className="text-xs text-muted-foreground">Lançamento rastreado com histórico contábil</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-4">
            {/* Seleção do Material */}
            <div className="space-y-1">
              <Label htmlFor="material_id">Material / Insumo *</Label>
              <select
                id="material_id"
                value={selectedMaterialId}
                onChange={handleMaterialChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Selecione um material...</option>
                {materiais.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.codigo} — {m.nome} (Atual: {Number(m.estoque_atual)} {m.unidade})
                  </option>
                ))}
              </select>
              {errors.material_id && (
                <p className="text-destructive text-xs">{errors.material_id.message}</p>
              )}
            </div>

            {/* Informações rápidas do material selecionado */}
            {materialAtual && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground block">Físico:</span>
                  <span className="font-semibold">{Number(materialAtual.estoque_atual)} {materialAtual.unidade}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Reservado:</span>
                  <span className="font-semibold text-amber-600">{Number(materialAtual.estoque_reservado)} {materialAtual.unidade}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Disponível:</span>
                  <span className="font-semibold text-green-600">
                    {Number(materialAtual.estoque_atual) - Number(materialAtual.estoque_reservado)} {materialAtual.unidade}
                  </span>
                </div>
              </div>
            )}

            {/* Tipo de Movimentação */}
            <div className="space-y-1">
              <Label htmlFor="tipo">Tipo de Operação *</Label>
              <select
                id="tipo"
                {...register('tipo')}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="ENTRADA">Entrada / Recebimento de Compra</option>
                <option value="SAIDA">Saída Avulsa</option>
                <option value="CONSUMO">Consumo de Produção</option>
                <option value="PERDA">Perda / Desperdício de Impressão</option>
                <option value="RESERVA">Reserva para Pedido/OP</option>
                <option value="AJUSTE">Ajuste de Inventário</option>
                <option value="DEVOLUCAO">Devolução ao Estoque</option>
              </select>
              <p className="text-[11px] text-muted-foreground">{tipoLabels[tipoSelecionado]?.desc}</p>
            </div>

            {/* Quantidade e Custo */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="quantidade">
                  Quantidade {materialAtual ? `(${materialAtual.unidade})` : ''} *
                </Label>
                <Input
                  id="quantidade"
                  placeholder="0.00"
                  {...register('quantidade')}
                />
                {errors.quantidade && (
                  <p className="text-destructive text-xs">{errors.quantidade.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="custo_unitario">
                  Custo Unitário (R$) {tipoSelecionado === 'ENTRADA' ? '*' : ''}
                </Label>
                <Input
                  id="custo_unitario"
                  placeholder="0.00"
                  disabled={tipoSelecionado !== 'ENTRADA'}
                  {...register('custo_unitario')}
                />
                {errors.custo_unitario && (
                  <p className="text-destructive text-xs">{errors.custo_unitario.message}</p>
                )}
              </div>
            </div>

            {/* Motivo / Justificativa */}
            <div className="space-y-1">
              <Label htmlFor="motivo">Motivo / Justificativa / Documento *</Label>
              <textarea
                id="motivo"
                rows={3}
                placeholder={
                  tipoSelecionado === 'ENTRADA'
                    ? 'Ex: NF 14592 - Fornecedor Vinil Silva'
                    : tipoSelecionado === 'PERDA'
                    ? 'Ex: Cabeça desalinhada no início da impressão da lona'
                    : 'Ex: Justificativa da movimentação ou número da ordem...'
                }
                {...register('motivo')}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
              {errors.motivo && (
                <p className="text-destructive text-xs">{errors.motivo.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={isSubmitting}>Confirmar Movimentação</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
