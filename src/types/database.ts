// ============================================================
// TIPOS DE BANCO DE DADOS — CLA MAKER LAB GESTÃO 360°
// Gerado manualmente — será atualizado à medida que as
// migrations são aplicadas no Supabase.
// ============================================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// ─── Enumerações ──────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN' | 'OPERADOR' | 'FINANCEIRO' | 'VISUALIZADOR'

export type PessoaTipo = 'PF' | 'PJ'

export type ClienteStatus = 'ATIVO' | 'INATIVO' | 'BLOQUEADO'

export type FornecedorStatus = 'ATIVO' | 'INATIVO'

export type MaterialUnidade =
  | 'UN'   // Unidade
  | 'M'    // Metro
  | 'M2'   // Metro quadrado
  | 'KG'   // Quilograma
  | 'L'    // Litro
  | 'ML'   // Mililitro
  | 'G'    // Grama
  | 'CX'   // Caixa
  | 'RL'   // Rolo
  | 'FLS'  // Folha

export type MaterialCategoria =
  | 'SUBSTRATO'
  | 'TINTA'
  | 'ACABAMENTO'
  | 'EMBALAGEM'
  | 'CONSUMIVEL'
  | 'OUTRO'

export type MovimentacaoTipo =
  | 'ENTRADA'
  | 'SAIDA'
  | 'RESERVA'
  | 'CONSUMO'
  | 'PERDA'
  | 'AJUSTE'
  | 'ESTORNO'
  | 'DEVOLUCAO'

export type OrcamentoStatus =
  | 'RASCUNHO'
  | 'ENVIADO'
  | 'APROVADO'
  | 'REPROVADO'
  | 'EXPIRADO'
  | 'CANCELADO'

export type PedidoStatus =
  | 'CONFIRMADO'
  | 'EM_PRODUCAO'
  | 'PRODUZIDO'
  | 'ENTREGUE'
  | 'CANCELADO'

export type OPStatus =
  | 'PENDENTE'
  | 'EM_PRODUCAO'
  | 'PAUSADA'
  | 'CONCLUIDA'
  | 'CANCELADA'

export type TrabalhoStatus =
  | 'AGUARDANDO'
  | 'EM_IMPRESSAO'
  | 'CONCLUIDO'
  | 'ERRO'
  | 'CANCELADO'

export type ContaStatus = 'ABERTA' | 'PAGA' | 'VENCIDA' | 'CANCELADA'

export type LancamentoTipo = 'RECEITA' | 'DESPESA' | 'TRANSFERENCIA'

// ─── Tabelas ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string
  email: string
  nome: string
  role: UserRole
  avatar_url: string | null
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface Cliente {
  id: string
  tipo: PessoaTipo
  nome: string
  razao_social: string | null
  cpf_cnpj: string | null
  ie: string | null
  email: string | null
  telefone: string | null
  celular: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  uf: string | null
  status: ClienteStatus
  limite_credito: string | null  // numeric(15,4)
  observacoes: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Fornecedor {
  id: string
  nome: string
  razao_social: string | null
  cnpj: string | null
  email: string | null
  telefone: string | null
  contato_nome: string | null
  cep: string | null
  logradouro: string | null
  numero: string | null
  cidade: string | null
  uf: string | null
  status: FornecedorStatus
  observacoes: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Produto {
  id: string
  codigo: string
  nome: string
  descricao: string | null
  categoria: string
  unidade: string
  preco_venda: string       // numeric(15,4)
  preco_custo: string       // numeric(15,4)
  lucro_estimado: string    // numeric(15,4)
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface Material {
  id: string
  codigo: string
  nome: string
  descricao: string | null
  categoria: MaterialCategoria
  unidade: MaterialUnidade
  custo_medio: string        // numeric(15,4)
  preco_compra_ultimo: string // numeric(15,4)
  estoque_atual: string      // numeric(15,4)
  estoque_minimo: string     // numeric(15,4)
  estoque_maximo: string | null // numeric(15,4)
  estoque_reservado: string  // numeric(15,4)
  fornecedor_id: string | null
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface Impressora {
  id: string
  nome: string
  modelo: string | null
  fabricante: string | null
  numero_serie: string | null
  largura_max_mm: number | null
  resolucao_dpi: string | null
  capacidade_diaria_m2: string | null // numeric(15,4)
  custo_por_m2: string               // numeric(15,4)
  ativa: boolean
  observacoes: string | null
  created_at: string
  updated_at: string
}

export interface EstoqueMovimentacao {
  id: string
  material_id: string
  tipo: MovimentacaoTipo
  quantidade: string         // numeric(15,4)
  custo_unitario: string     // numeric(15,4)
  custo_total: string        // numeric(15,4)
  saldo_anterior: string     // numeric(15,4)
  saldo_posterior: string    // numeric(15,4)
  referencia_tipo: string | null  // 'PEDIDO'|'OP'|'COMPRA'|'AJUSTE'
  referencia_id: string | null
  motivo: string | null
  estorno_de: string | null  // id da movimentação original
  user_id: string
  created_at: string
  material?: Material
  user?: Profile
}

export interface Orcamento {
  id: string
  numero: string
  cliente_id: string
  status: OrcamentoStatus
  validade_dias: number
  data_validade: string
  subtotal: string           // numeric(15,4)
  desconto: string           // numeric(15,4)
  total: string              // numeric(15,4)
  observacoes: string | null
  condicoes_pagamento: string | null
  user_id: string
  created_at: string
  updated_at: string
  cliente?: Cliente
  itens?: OrcamentoItem[]
}

export interface OrcamentoItem {
  id: string
  orcamento_id: string
  descricao: string
  quantidade: string         // numeric(15,4)
  unidade: string
  preco_unitario: string     // numeric(15,4)
  desconto_item: string      // numeric(15,4)
  total_item: string         // numeric(15,4)
  custo_estimado: string     // numeric(15,4)
  margem_estimada: string    // numeric(15,4)
  ordem: number
}

export interface Pedido {
  id: string
  numero: string
  orcamento_id: string | null
  cliente_id: string
  status: PedidoStatus
  forma_pagamento?: string | null
  status_pagamento?: string | null
  data_venda?: string | null
  data_entrega_prevista: string | null
  subtotal: string           // numeric(15,4)
  desconto: string           // numeric(15,4)
  total: string              // numeric(15,4)
  total_custo: string        // numeric(15,4)
  lucro_bruto: string        // numeric(15,4)
  observacoes: string | null
  user_id: string
  created_at: string
  updated_at: string
  cliente?: Cliente
  itens?: PedidoItem[]
  ordens_producao?: OrdemProducao[]
}

export interface PedidoItem {
  id: string
  pedido_id: string
  produto_id?: string | null
  descricao: string
  quantidade: string
  unidade: string
  preco_unitario: string
  desconto_item: string
  total_item: string
  custo_estimado: string
  ordem: number
  produto?: Produto | null
}

export interface OrdemProducao {
  id: string
  numero: string
  pedido_id: string
  status: OPStatus
  data_inicio_prevista: string | null
  data_fim_prevista: string | null
  data_inicio_real: string | null
  data_fim_real: string | null
  observacoes: string | null
  user_id: string
  created_at: string
  updated_at: string
  pedido?: Pedido
  trabalhos?: OPTrabalho[]
}

export interface OPTrabalho {
  id: string
  op_id: string
  impressora_id: string
  descricao: string
  status: TrabalhoStatus
  area_m2: string            // numeric(15,4)
  tempo_estimado_min: number
  tempo_real_min: number | null
  custo_estimado: string     // numeric(15,4)
  custo_real: string | null  // numeric(15,4)
  perda_m2: string           // numeric(15,4)
  created_at: string
  updated_at: string
  impressora?: Impressora
}

export interface ContaReceber {
  id: string
  pedido_id: string | null
  cliente_id: string
  descricao: string
  valor: string              // numeric(15,4)
  valor_recebido: string     // numeric(15,4)
  data_vencimento: string
  data_recebimento: string | null
  status: ContaStatus
  observacoes: string | null
  created_at: string
  updated_at: string
  cliente?: Cliente
}

export interface ContaPagar {
  id: string
  fornecedor_id: string | null
  descricao: string
  valor: string              // numeric(15,4)
  valor_pago: string         // numeric(15,4)
  data_vencimento: string
  data_pagamento: string | null
  status: ContaStatus
  categoria: string | null
  observacoes: string | null
  created_at: string
  updated_at: string
  fornecedor?: Fornecedor
}

export interface LancamentoFinanceiro {
  id: string
  tipo: LancamentoTipo
  descricao: string
  valor: string              // numeric(15,4)
  data_lancamento: string
  referencia_tipo: string | null
  referencia_id: string | null
  user_id: string
  created_at: string
}

export interface AuditLog {
  id: string
  tabela: string
  operacao: string
  registro_id: string
  dados_antes: Json | null
  dados_depois: Json | null
  user_id: string | null
  ip: string | null
  created_at: string
}

// ─── Database Type (Supabase) ─────────────────────────────────────────────────

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'created_at' | 'updated_at'>
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>
      }
      clientes: {
        Row: Cliente
        Insert: Omit<Cliente, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Cliente, 'id' | 'created_at'>>
      }
      fornecedores: {
        Row: Fornecedor
        Insert: Omit<Fornecedor, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Fornecedor, 'id' | 'created_at'>>
      }
      materiais: {
        Row: Material
        Insert: Omit<Material, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Material, 'id' | 'created_at'>>
      }
      impressoras: {
        Row: Impressora
        Insert: Omit<Impressora, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Impressora, 'id' | 'created_at'>>
      }
      estoque_movimentacoes: {
        Row: EstoqueMovimentacao
        Insert: Omit<EstoqueMovimentacao, 'id' | 'created_at'>
        Update: never
      }
      orcamentos: {
        Row: Orcamento
        Insert: Omit<Orcamento, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Orcamento, 'id' | 'created_at'>>
      }
      orcamento_itens: {
        Row: OrcamentoItem
        Insert: Omit<OrcamentoItem, 'id'>
        Update: Partial<Omit<OrcamentoItem, 'id'>>
      }
      pedidos: {
        Row: Pedido
        Insert: Omit<Pedido, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Pedido, 'id' | 'created_at'>>
      }
      pedido_itens: {
        Row: PedidoItem
        Insert: Omit<PedidoItem, 'id'>
        Update: Partial<Omit<PedidoItem, 'id'>>
      }
      ordens_producao: {
        Row: OrdemProducao
        Insert: Omit<OrdemProducao, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<OrdemProducao, 'id' | 'created_at'>>
      }
      op_trabalhos: {
        Row: OPTrabalho
        Insert: Omit<OPTrabalho, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<OPTrabalho, 'id' | 'created_at'>>
      }
      contas_receber: {
        Row: ContaReceber
        Insert: Omit<ContaReceber, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<ContaReceber, 'id' | 'created_at'>>
      }
      contas_pagar: {
        Row: ContaPagar
        Insert: Omit<ContaPagar, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<ContaPagar, 'id' | 'created_at'>>
      }
      lancamentos_financeiros: {
        Row: LancamentoFinanceiro
        Insert: Omit<LancamentoFinanceiro, 'id' | 'created_at'>
        Update: never
      }
      audit_log: {
        Row: AuditLog
        Insert: Omit<AuditLog, 'id' | 'created_at'>
        Update: never
      }
    }
  }
}
