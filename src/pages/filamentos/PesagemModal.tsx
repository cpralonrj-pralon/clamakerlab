import { useState } from 'react'
import { Scale, Disc } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { FilamentoItem, FilamentoMeta } from './types'

interface PesagemModalProps {
  open: boolean
  onClose: () => void
  filamento: FilamentoItem | null
  onSuccess: () => void
}

export function PesagemModal({ open, onClose, filamento, onSuccess }: PesagemModalProps) {
  const { toast } = useToast()
  const [pesoPesadoG, setPesoPesadoG] = useState<number>(filamento ? filamento.meta.peso_aberto_g : 500)
  const [salvando, setSalvando] = useState(false)

  if (!open || !filamento) return null

  const fechados = Number(filamento.meta.carreteis_fechados || 0)
  const pesoPadrao = Number(filamento.meta.peso_carretel_g || 1000)

  const handleConfirmar = async (e: React.FormEvent) => {
    e.preventDefault()

    if (pesoPesadoG < 0) {
      toast({ variant: 'destructive', title: 'O peso não pode ser negativo.' })
      return
    }

    setSalvando(true)

    try {
      const diferencaG = pesoPesadoG - (filamento.meta.peso_aberto_g || 0)
      const totalGramasFinal = fechados * pesoPadrao + pesoPesadoG
      const totalKgFinal = totalGramasFinal / 1000

      const novaMeta: FilamentoMeta = {
        ...filamento.meta,
        peso_aberto_g: pesoPesadoG,
      }

      // Atualiza no banco
      const { error: matError } = await supabase
        .from('materiais')
        .update({
          descricao: JSON.stringify(novaMeta),
          estoque_atual: totalKgFinal,
          updated_at: new Date().toISOString(),
        })
        .eq('id', filamento.id)

      if (matError) throw matError

      // Registra movimentação de ajuste
      const { data: authUser } = await supabase.auth.getUser()
      if (authUser?.user?.id && diferencaG !== 0) {
        await supabase.from('estoque_movimentacoes').insert({
          material_id: filamento.id,
          tipo: 'AJUSTE',
          quantidade: (Math.abs(diferencaG) / 1000).toFixed(4),
          custo_unitario: filamento.preco_kg.toFixed(4),
          custo_total: ((Math.abs(diferencaG) / 1000) * filamento.preco_kg).toFixed(4),
          saldo_anterior: filamento.total_peso_kg.toFixed(4),
          saldo_posterior: totalKgFinal.toFixed(4),
          motivo: `Ajuste de pesagem na balança (${diferencaG > 0 ? '+' : ''}${diferencaG}g)`,
          user_id: authUser.user.id,
        })
      }

      toast({
        title: 'Pesagem registrada! ⚖️',
        description: `Carretel aberto ajustado para ${pesoPesadoG}g. Total em estoque: ${totalGramasFinal}g.`,
      })

      onSuccess()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar pesagem',
        description: err.message,
      })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-md flex flex-col border border-border">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
              style={{ backgroundColor: filamento.meta.cor_hex }}
            >
              <Disc className="w-4 h-4 text-white drop-shadow" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">Ajustar Peso na Balança</h3>
              <p className="text-xs text-muted-foreground">{filamento.nome}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleConfirmar} className="p-6 space-y-4">
          <div className="p-3 rounded-lg border border-border bg-muted/30 text-xs">
            <span className="text-muted-foreground block">Peso registrado anteriormente no carretel aberto:</span>
            <span className="font-bold text-foreground text-sm">{filamento.meta.peso_aberto_g} g</span>
          </div>

          <div>
            <Label className="text-xs font-semibold">Peso Líquido Atual do Filamento Aberto (g) *</Label>
            <div className="relative mt-1.5">
              <Input
                type="number"
                min="0"
                step="any"
                value={pesoPesadoG}
                onChange={(e) => setPesoPesadoG(parseFloat(e.target.value) || 0)}
                className="text-lg font-bold text-orange-600 dark:text-orange-400 pl-3 pr-12"
                autoFocus
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                gramas
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground mt-1 block">
              Dica: Desconte o peso do carretel vazio (tara de ~200g a 250g) se pesou com a bobina.
            </span>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold"
            >
              <Scale className="w-4 h-4 mr-1" />
              {salvando ? 'Salvando...' : 'Atualizar Peso'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
