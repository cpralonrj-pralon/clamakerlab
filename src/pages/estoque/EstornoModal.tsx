import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { EstoqueMovimentacao } from '@/types/database'

const estornoSchema = z.object({
  motivo: z.string().min(5, 'Informe o motivo detalhado do estorno (mínimo 5 caracteres)').max(300),
})

type EstornoFormData = z.infer<typeof estornoSchema>

interface EstornoModalProps {
  open: boolean
  onClose: () => void
  movimentacao: EstoqueMovimentacao | null
  onSuccess: () => void
}

export function EstornoModal({ open, onClose, movimentacao, onSuccess }: EstornoModalProps) {
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EstornoFormData>({
    resolver: zodResolver(estornoSchema),
    defaultValues: { motivo: '' },
  })

  if (!open || !movimentacao) return null

  const onSubmit = async (data: EstornoFormData) => {
    // Regra: O estorno inverte a operação original gerando um novo registro vinculado ao anterior
    const { error } = await supabase.rpc('registrar_movimentacao_estoque', {
      p_material_id: movimentacao.material_id,
      p_tipo: 'ESTORNO',
      p_quantidade: Number(movimentacao.quantidade),
      p_custo_unitario: Number(movimentacao.custo_unitario),
      p_referencia_tipo: 'ESTORNO',
      p_referencia_id: movimentacao.id,
      p_motivo: `[ESTORNO MOV ${movimentacao.id.substring(0, 8)}] ${data.motivo}`,
    })

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Erro ao processar estorno',
        description: error.message,
      })
      return
    }

    toast({
      variant: 'default',
      title: 'Estorno realizado com sucesso!',
      description: `Movimentação ${movimentacao.id.substring(0, 8)} devidamente cancelada por contrapartida.`,
    })

    reset()
    onSuccess()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-md flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2 text-amber-600">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-lg font-semibold text-foreground">Confirmar Estorno</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="p-6 space-y-4">
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
              <p className="font-semibold mb-1">Regra de Auditoria e Integridade Contábil:</p>
              <p>
                Lançamentos confirmados <strong>nunca são excluídos</strong>. Um novo registro de estorno
                será gravado com sinal invertido, referenciando esta movimentação original.
              </p>
            </div>

            <div className="space-y-1.5 text-xs text-muted-foreground border-y border-border py-3">
              <div className="flex justify-between">
                <span>Material:</span>
                <span className="font-medium text-foreground">{movimentacao.material?.nome || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span>Operação Original:</span>
                <span className="font-medium text-foreground">{movimentacao.tipo}</span>
              </div>
              <div className="flex justify-between">
                <span>Quantidade:</span>
                <span className="font-semibold text-foreground">{formatNumber(movimentacao.quantidade)}</span>
              </div>
              <div className="flex justify-between">
                <span>Custo Total:</span>
                <span className="font-medium text-foreground">{formatCurrency(movimentacao.custo_total)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="motivo">Motivo do Estorno *</Label>
              <textarea
                id="motivo"
                rows={3}
                placeholder="Descreva detalhadamente a justificativa para auditoria..."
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
            <Button type="submit" variant="destructive" loading={isSubmitting}>
              Confirmar Estorno
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
