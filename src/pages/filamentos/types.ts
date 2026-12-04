export interface FilamentoMeta {
  tipo_material: string
  cor_nome: string
  cor_hex: string
  marca: string
  diametro: string
  temp_bico: string
  temp_mesa: string
  peso_carretel_g: number
  carreteis_fechados: number
  peso_aberto_g: number
  localizacao?: string
  observacoes?: string
}

export interface FilamentoItem {
  id: string
  codigo: string
  nome: string
  meta: FilamentoMeta
  preco_kg: number
  total_peso_g: number
  total_peso_kg: number
  valor_total: number
  estoque_minimo_g: number
  ativo: boolean
  updated_at: string
}
