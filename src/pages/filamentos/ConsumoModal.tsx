import { useState } from 'react'
import { ArrowDownRight, Check, Disc, AlertTriangle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/hooks/useToast'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { FilamentoItem, FilamentoMeta } from './types'

interface ConsumoModalProps {
  open: boolean
  onClose: () => void
  filamento: FilamentoItem | null
  onSuccess: () => void
}

export function ConsumoModal({ open, onClose, filamento, onSuccess }: ConsumoModalProps) {
  const { toast } = useToast()
  const [gramasConsumidas, setGramasConsumidas] = useState<number>(50)
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)

  if (!open || !filamento) return null

  const pesoAtualAberto = Number(filamento.meta.peso_aberto_g || 0)
  const fechados = Number(filamento.meta.carreteis_fechados || 0)
  const pesoPadrao = Number(filamento.meta.peso_carretel_g || 1000)

  // Cálculo da baixa
  const novoPesoAberto = pesoAtualAberto - gramasConsumidas
  const vaiPrecisarAbrirRolo = novoPesoAberto < 0

  const handleConfirmar = async (e: React.FormEvent) => {
    e.preventDefault()

    if (gramasConsumidas <= 0) {
      toast({ variant: 'destructive', title: 'Informe um valor de consumo maior que zero.' })
      return
    }

    if (gramasConsumidas > filamento.total_peso_g) {
      toast({
        variant: 'destructive',
        title: 'Estoque insuficiente',
        description: `Você tentou baixar ${gramasConsumidas}g, mas só existem ${filamento.total_peso_g}g disponíveis no estoque total deste filamento.`,
      })
      return
    }

    setSalvando(true)

    try {
      let finalFechados = fechados
      let finalAberto = novoPesoAberto

      // Se o carretel aberto não for suficiente, abre carretéis fechados
      if (finalAberto < 0) {
        while (finalAberto < 0 && finalFechados > 0) {
          finalFechados -= 1
          finalAberto += pesoPadrao
        }
      }

      const totalGramasFinal = finalFechados * pesoPadrao + Math.max(0, finalAberto)
      const totalKgFinal = totalGramasFinal / 1000

      const novaMeta: FilamentoMeta = {
        ...filamento.meta,
        carreteis_fechados: finalFechados,
        peso_aberto_g: Math.max(0, finalAberto),
      }

      // Atualiza o material
      const { error: matError } = await supabase
        .from('materiais')
        .update({
          descricao: JSON.stringify(novaMeta),
          estoque_atual: totalKgFinal,
          updated_at: new Date().toISOString(),
        })
        .eq('id', filamento.id)

      if (matError) throw matError

      // Registra a movimentação no histórico de estoque
      const { data: authUser } = await supabase.auth.getUser()
      if (authUser?.user?.id) {
        await supabase.from('estoque_movimentacoes').insert({
          material_id: filamento.id,
          tipo: 'CONSUMO',
          quantidade: (gramasConsumidas / 1000).toFixed(4),
          custo_unitario: filamento.preco_kg.toFixed(4),
          custo_total: ((gramasConsumidas / 1000) * filamento.preco_kg).toFixed(4),
          saldo_anterior: filamento.total_peso_kg.toFixed(4),
          saldo_posterior: totalKgFinal.toFixed(4),
          motivo: motivo || 'Consumo em impressão 3D',
          user_id: authUser.user.id,
        })
      }

      toast({
        title: 'Baixa de impressão realizada! 📉',
        description: `-${gramasConsumidas}g de ${filamento.nome}. Restam ${totalGramasFinal}g no estoque.`,
      })

      onSuccess()
      onClose()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar consumo',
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
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
              style={{ backgroundColor: filamento.meta.cor_hex }}
            >
              <Disc className="w-4 h-4 text-white drop-shadow" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">Baixar Consumo de Impressão</h3>
              <p className="text-xs text-muted-foreground">{filamento.nome}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <form onSubmit={handleConfirmar} className="p-6 space-y-4">
          {/* Status Atual do Carretel */}
          <div className="p-3 rounded-lg border border-border bg-muted/30 flex justify-between items-center text-xs">
            <div>
              <span className="text-muted-foreground block">Carretel em Uso:</span>
              <span className="font-bold text-foreground text-sm">{pesoAtualAberto} g</span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block">Carretéis Lacrados:</span>
              <span className="font-bold text-foreground text-sm">{fechados} rolo(s)</span>
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Peso Gasto na Impressão (gramas) *</Label>
            <div className="relative mt-1.5">
              <Input
                type="number"
                min="1"
                step="any"
                value={gramasConsumidas}
                onChange={(e) => setGramasConsumidas(parseFloat(e.target.value) || 0)}
                className="text-lg font-bold text-orange-600 dark:text-orange-400 pl-3 pr-12"
                autoFocus
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                gramas
              </span>
            </div>
            <div className="flex gap-1.5 mt-2">
              {[25, 50, 100, 150, 200].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGramasConsumidas(g)}
                  className="px-2 py-1 text-[11px] font-semibold rounded bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border"
                >
                  +{g}g
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold">Identificação da Peça / Impressão</Label>
            <Input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex: Escultura Nossa Senhora, Chaveiro Botafogo..."
              className="mt-1.5 text-xs"
            />
          </div>

          {/* Aviso se vai abrir novo carretel */}
          {vaiPrecisarAbrirRolo && fechados > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                O consumo ({gramasConsumidas}g) é maior que o saldo do rolo aberto ({pesoAtualAberto}g). O sistema abrirá automaticamente 1 carretel lacrado.
              </span>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              className="bg-orange-500 hover:bg-orange-600 text-white font-bold"
            >
              <ArrowDownRight className="w-4 h-4 mr-1" />
              {salvando ? 'Registrando...' : 'Confirmar Baixa'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
