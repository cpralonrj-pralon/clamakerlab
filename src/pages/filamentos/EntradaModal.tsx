import { useState } from 'react'
import { Plus, Disc } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { FilamentoItem, FilamentoMeta } from './types'

interface EntradaModalProps {
  open: boolean
  onClose: () => void
  filamento: FilamentoItem | null
  onSuccess: () => void
}

export function EntradaModal({ open, onClose, filamento, onSuccess }: EntradaModalProps) {
  const { toast } = useToast()
  const [novosCarreteis, setNovosCarreteis] = useState<number>(1)
  const [precoKg, setPrecoKg] = useState<number>(filamento ? filamento.preco_kg : 99.99)
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  if (!open || !filamento) return null

  const fechadosAtuais = Number(filamento.meta.carreteis_fechados || 0)
  const pesoAberto = Number(filamento.meta.peso_aberto_g || 0)
  const pesoPadrao = Number(filamento.meta.peso_carretel_g || 1000)

  const handleConfirmar = async (e: React.FormEvent) => {
    e.preventDefault()

    if (novosCarreteis <= 0) {
      toast({ variant: 'destructive', title: 'Informe ao menos 1 carretel para entrada.' })
      return
    }

    setSalvando(true)

    try {
      const finalFechados = fechadosAtuais + novosCarreteis
      const totalGramasFinal = finalFechados * pesoPadrao + pesoAberto
      const totalKgFinal = totalGramasFinal / 1000

      const novaMeta: FilamentoMeta = {
        ...filamento.meta,
        carreteis_fechados: finalFechados,
      }

      // Atualiza no banco
      const { error: matError } = await supabase
        .from('materiais')
        .update({
          descricao: JSON.stringify(novaMeta),
          custo_medio: precoKg,
          estoque_atual: totalKgFinal,
          preco_compra_ultimo: precoKg,
          updated_at: new Date().toISOString(),
        })
        .eq('id', filamento.id)

      if (matError) throw matError

      // Registra a movimentação de entrada
      const { data: authUser } = await supabase.auth.getUser()
      if (authUser?.user?.id) {
        await supabase.from('estoque_movimentacoes').insert({
          material_id: filamento.id,
          tipo: 'ENTRADA',
          quantidade: ((novosCarreteis * pesoPadrao) / 1000).toFixed(4),
          custo_unitario: precoKg.toFixed(4),
          custo_total: (((novosCarreteis * pesoPadrao) / 1000) * precoKg).toFixed(4),
          saldo_anterior: filamento.total_peso_kg.toFixed(4),
          saldo_posterior: totalKgFinal.toFixed(4),
          motivo: observacoes || `Entrada de ${novosCarreteis} carretel(is) novos`,
          user_id: authUser.user.id,
        })
      }

      toast({
        title: 'Entrada registrada com sucesso! 📦',
        description: `+${novosCarreteis} rolo(s) de ${filamento.nome}. Total: ${finalFechados} fechados + ${pesoAberto}g em uso.`,
      })

      onSuccess()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar entrada',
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
              <h3 className="font-bold text-foreground text-sm">Entrada de Novos Carretéis</h3>
              <p className="text-xs text-muted-foreground">{filamento.nome}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleConfirmar} className="p-6 space-y-4">
          <div>
            <Label className="text-xs font-semibold">Quantidade de Carretéis Novos (Lacrados) *</Label>
            <div className="flex items-center gap-2 mt-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setNovosCarreteis((c) => Math.max(1, c - 1))}
              >
                -
              </Button>
              <Input
                type="number"
                min="1"
                step="1"
                value={novosCarreteis}
                onChange={(e) => setNovosCarreteis(parseInt(e.target.value, 10) || 1)}
                className="text-center font-bold text-lg"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setNovosCarreteis((c) => c + 1)}
              >
                +
              </Button>
            </div>
            <span className="text-[11px] text-muted-foreground mt-1 block text-center">
              Total adicionado: +{(novosCarreteis * pesoPadrao) / 1000} kg ({novosCarreteis * pesoPadrao} g)
            </span>
          </div>

          <div>
            <Label className="text-xs font-semibold">Custo Pago por Kg (R$/kg)</Label>
            <div className="relative mt-1.5">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                R$
              </span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={precoKg}
                onChange={(e) => setPrecoKg(parseFloat(e.target.value) || 0)}
                className="pl-9 font-medium text-sm"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Nota / Fornecedor / Observação</Label>
            <Input
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Compra Shopee, NF 1234, Lote 99..."
              className="mt-1.5 text-xs"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              <Plus className="w-4 h-4 mr-1" />
              {salvando ? 'Salvando...' : 'Confirmar Entrada'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
