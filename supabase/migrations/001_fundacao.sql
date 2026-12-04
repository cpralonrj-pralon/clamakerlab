-- ============================================================
-- MIGRATION 001 — Fundação do banco de dados
-- CLA MAKER LAB GESTÃO 360°
-- ============================================================

-- Habilita extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── ENUMERAÇÕES ─────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('ADMIN', 'OPERADOR', 'FINANCEIRO', 'VISUALIZADOR');
CREATE TYPE pessoa_tipo AS ENUM ('PF', 'PJ');
CREATE TYPE cliente_status AS ENUM ('ATIVO', 'INATIVO', 'BLOQUEADO');
CREATE TYPE fornecedor_status AS ENUM ('ATIVO', 'INATIVO');
CREATE TYPE material_unidade AS ENUM ('UN', 'M', 'M2', 'KG', 'L', 'ML', 'G', 'CX', 'RL', 'FLS');
CREATE TYPE material_categoria AS ENUM ('SUBSTRATO', 'TINTA', 'ACABAMENTO', 'EMBALAGEM', 'CONSUMIVEL', 'OUTRO');
CREATE TYPE movimentacao_tipo AS ENUM ('ENTRADA', 'SAIDA', 'RESERVA', 'CONSUMO', 'PERDA', 'AJUSTE', 'ESTORNO', 'DEVOLUCAO');
CREATE TYPE orcamento_status AS ENUM ('RASCUNHO', 'ENVIADO', 'APROVADO', 'REPROVADO', 'EXPIRADO', 'CANCELADO');
CREATE TYPE pedido_status AS ENUM ('CONFIRMADO', 'EM_PRODUCAO', 'PRODUZIDO', 'ENTREGUE', 'CANCELADO');
CREATE TYPE op_status AS ENUM ('PENDENTE', 'EM_PRODUCAO', 'PAUSADA', 'CONCLUIDA', 'CANCELADA');
CREATE TYPE trabalho_status AS ENUM ('AGUARDANDO', 'EM_IMPRESSAO', 'CONCLUIDO', 'ERRO', 'CANCELADO');
CREATE TYPE conta_status AS ENUM ('ABERTA', 'PAGA', 'VENCIDA', 'CANCELADA');
CREATE TYPE lancamento_tipo AS ENUM ('RECEITA', 'DESPESA', 'TRANSFERENCIA');

-- ─── TABELA: profiles ─────────────────────────────────────────────────────────
-- Estende auth.users do Supabase com dados do perfil e papel

CREATE TABLE public.profiles (
    id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email       TEXT NOT NULL,
    nome        TEXT NOT NULL,
    role        user_role NOT NULL DEFAULT 'OPERADOR',
    avatar_url  TEXT,
    ativo       BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: usuário lê próprio perfil" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles: admin lê todos" ON public.profiles
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

CREATE POLICY "profiles: usuário atualiza próprio perfil" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles: admin gerencia todos" ON public.profiles
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );

-- Trigger: cria profile automaticamente ao criar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    INSERT INTO public.profiles (id, email, nome, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'OPERADOR')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: atualiza updated_at automaticamente
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: clientes ─────────────────────────────────────────────────────────

CREATE TABLE public.clientes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipo            pessoa_tipo NOT NULL DEFAULT 'PJ',
    nome            TEXT NOT NULL,
    razao_social    TEXT,
    cpf_cnpj        TEXT,
    ie              TEXT,
    email           TEXT,
    telefone        TEXT,
    celular         TEXT,
    cep             TEXT,
    logradouro      TEXT,
    numero          TEXT,
    complemento     TEXT,
    bairro          TEXT,
    cidade          TEXT,
    uf              CHAR(2),
    status          cliente_status NOT NULL DEFAULT 'ATIVO',
    limite_credito  NUMERIC(15,4) DEFAULT 0,
    observacoes     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_clientes_nome ON public.clientes (nome);
CREATE INDEX idx_clientes_cpf_cnpj ON public.clientes (cpf_cnpj);
CREATE INDEX idx_clientes_status ON public.clientes (status);
CREATE INDEX idx_clientes_deleted_at ON public.clientes (deleted_at) WHERE deleted_at IS NULL;

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clientes: autenticados leem" ON public.clientes
    FOR SELECT TO authenticated USING (deleted_at IS NULL);

CREATE POLICY "clientes: autenticados escrevem" ON public.clientes
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER clientes_updated_at BEFORE UPDATE ON public.clientes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: fornecedores ─────────────────────────────────────────────────────

CREATE TABLE public.fornecedores (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome            TEXT NOT NULL,
    razao_social    TEXT,
    cnpj            TEXT,
    email           TEXT,
    telefone        TEXT,
    contato_nome    TEXT,
    cep             TEXT,
    logradouro      TEXT,
    numero          TEXT,
    cidade          TEXT,
    uf              CHAR(2),
    status          fornecedor_status NOT NULL DEFAULT 'ATIVO',
    observacoes     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_fornecedores_nome ON public.fornecedores (nome);
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fornecedores: autenticados leem" ON public.fornecedores
    FOR SELECT TO authenticated USING (deleted_at IS NULL);

CREATE POLICY "fornecedores: autenticados escrevem" ON public.fornecedores
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER fornecedores_updated_at BEFORE UPDATE ON public.fornecedores
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: materiais ────────────────────────────────────────────────────────

CREATE TABLE public.materiais (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    codigo                  TEXT NOT NULL UNIQUE,
    nome                    TEXT NOT NULL,
    descricao               TEXT,
    categoria               material_categoria NOT NULL DEFAULT 'CONSUMIVEL',
    unidade                 material_unidade NOT NULL DEFAULT 'UN',
    custo_medio             NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (custo_medio >= 0),
    preco_compra_ultimo     NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (preco_compra_ultimo >= 0),
    estoque_atual           NUMERIC(15,4) NOT NULL DEFAULT 0,
    estoque_minimo          NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
    estoque_maximo          NUMERIC(15,4) CHECK (estoque_maximo IS NULL OR estoque_maximo >= 0),
    estoque_reservado       NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (estoque_reservado >= 0),
    fornecedor_id           UUID REFERENCES public.fornecedores(id),
    ativo                   BOOLEAN NOT NULL DEFAULT true,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_materiais_codigo ON public.materiais (codigo);
CREATE INDEX idx_materiais_categoria ON public.materiais (categoria);
CREATE INDEX idx_materiais_estoque_baixo ON public.materiais (estoque_atual, estoque_minimo)
    WHERE estoque_atual < estoque_minimo;

ALTER TABLE public.materiais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "materiais: autenticados leem" ON public.materiais
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "materiais: autenticados escrevem" ON public.materiais
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER materiais_updated_at BEFORE UPDATE ON public.materiais
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Sequência para código automático de material
CREATE SEQUENCE IF NOT EXISTS seq_material_codigo START 1;

CREATE OR REPLACE FUNCTION public.gerar_codigo_material()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.codigo IS NULL OR NEW.codigo = '' THEN
        NEW.codigo = 'MAT-' || LPAD(nextval('seq_material_codigo')::text, 5, '0');
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER materiais_codigo BEFORE INSERT ON public.materiais
    FOR EACH ROW EXECUTE FUNCTION public.gerar_codigo_material();

-- ─── TABELA: impressoras ──────────────────────────────────────────────────────

CREATE TABLE public.impressoras (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nome                    TEXT NOT NULL,
    modelo                  TEXT,
    fabricante              TEXT,
    numero_serie            TEXT,
    largura_max_mm          NUMERIC(10,2),
    resolucao_dpi           TEXT,
    capacidade_diaria_m2    NUMERIC(15,4),
    custo_por_m2            NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (custo_por_m2 >= 0),
    ativa                   BOOLEAN NOT NULL DEFAULT true,
    observacoes             TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.impressoras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "impressoras: autenticados leem" ON public.impressoras
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "impressoras: autenticados escrevem" ON public.impressoras
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER impressoras_updated_at BEFORE UPDATE ON public.impressoras
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: estoque_movimentacoes ────────────────────────────────────────────
-- APPEND-ONLY: nunca deletar movimentações. Usar ESTORNO.

CREATE TABLE public.estoque_movimentacoes (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_id         UUID NOT NULL REFERENCES public.materiais(id),
    tipo                movimentacao_tipo NOT NULL,
    quantidade          NUMERIC(15,4) NOT NULL,
    custo_unitario      NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (custo_unitario >= 0),
    custo_total         NUMERIC(15,4) NOT NULL GENERATED ALWAYS AS (quantidade * custo_unitario) STORED,
    saldo_anterior      NUMERIC(15,4) NOT NULL,
    saldo_posterior     NUMERIC(15,4) NOT NULL,
    referencia_tipo     TEXT,
    referencia_id       UUID,
    motivo              TEXT,
    estorno_de          UUID REFERENCES public.estoque_movimentacoes(id),
    user_id             UUID NOT NULL REFERENCES auth.users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- NÃO PERMITIR UPDATE nem DELETE
CREATE RULE estoque_no_update AS ON UPDATE TO public.estoque_movimentacoes DO INSTEAD NOTHING;
CREATE RULE estoque_no_delete AS ON DELETE TO public.estoque_movimentacoes DO INSTEAD NOTHING;

CREATE INDEX idx_estoque_mov_material ON public.estoque_movimentacoes (material_id, created_at DESC);
CREATE INDEX idx_estoque_mov_tipo ON public.estoque_movimentacoes (tipo);
CREATE INDEX idx_estoque_mov_ref ON public.estoque_movimentacoes (referencia_tipo, referencia_id);

ALTER TABLE public.estoque_movimentacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "estoque: autenticados leem" ON public.estoque_movimentacoes
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "estoque: autenticados inserem" ON public.estoque_movimentacoes
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Função para movimentar estoque com atualização do custo médio ponderado
CREATE OR REPLACE FUNCTION public.registrar_movimentacao_estoque(
    p_material_id       UUID,
    p_tipo              movimentacao_tipo,
    p_quantidade        NUMERIC,
    p_custo_unitario    NUMERIC DEFAULT NULL,
    p_referencia_tipo   TEXT DEFAULT NULL,
    p_referencia_id     UUID DEFAULT NULL,
    p_motivo            TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_material          RECORD;
    v_saldo_anterior    NUMERIC;
    v_saldo_posterior   NUMERIC;
    v_custo_unitario    NUMERIC;
    v_novo_custo_medio  NUMERIC;
    v_mov_id            UUID;
BEGIN
    -- Busca material com lock para evitar race condition
    SELECT * INTO v_material FROM public.materiais WHERE id = p_material_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Material % não encontrado', p_material_id;
    END IF;

    v_saldo_anterior := v_material.estoque_atual;
    v_custo_unitario := COALESCE(p_custo_unitario, v_material.custo_medio);

    -- Calcula novo saldo
    IF p_tipo IN ('ENTRADA', 'DEVOLUCAO', 'AJUSTE') THEN
        v_saldo_posterior := v_saldo_anterior + p_quantidade;

        -- Custo médio ponderado (somente em entradas)
        IF p_tipo = 'ENTRADA' AND p_custo_unitario IS NOT NULL AND p_custo_unitario > 0 THEN
            IF v_saldo_anterior > 0 THEN
                v_novo_custo_medio := (
                    (v_saldo_anterior * v_material.custo_medio) +
                    (p_quantidade * p_custo_unitario)
                ) / (v_saldo_anterior + p_quantidade);
            ELSE
                v_novo_custo_medio := p_custo_unitario;
            END IF;
        ELSE
            v_novo_custo_medio := v_material.custo_medio;
        END IF;

    ELSIF p_tipo IN ('SAIDA', 'CONSUMO', 'PERDA') THEN
        -- Verifica saldo disponível
        IF (v_saldo_anterior - v_material.estoque_reservado) < p_quantidade THEN
            RAISE EXCEPTION 'Saldo insuficiente. Disponível: %, Solicitado: %',
                (v_saldo_anterior - v_material.estoque_reservado), p_quantidade;
        END IF;
        v_saldo_posterior := v_saldo_anterior - p_quantidade;
        v_novo_custo_medio := v_material.custo_medio;

    ELSIF p_tipo = 'RESERVA' THEN
        IF v_saldo_anterior < p_quantidade THEN
            RAISE EXCEPTION 'Saldo insuficiente para reserva. Disponível: %, Solicitado: %',
                v_saldo_anterior, p_quantidade;
        END IF;
        v_saldo_posterior := v_saldo_anterior; -- Reserva não altera saldo físico
        v_novo_custo_medio := v_material.custo_medio;

        -- Atualiza estoque_reservado
        UPDATE public.materiais
        SET estoque_reservado = estoque_reservado + p_quantidade
        WHERE id = p_material_id;

    ELSIF p_tipo = 'ESTORNO' THEN
        v_saldo_posterior := v_saldo_anterior + p_quantidade;
        v_novo_custo_medio := v_material.custo_medio;
    END IF;

    -- Registra movimentação
    INSERT INTO public.estoque_movimentacoes (
        material_id, tipo, quantidade, custo_unitario,
        saldo_anterior, saldo_posterior,
        referencia_tipo, referencia_id, motivo,
        user_id
    ) VALUES (
        p_material_id, p_tipo, p_quantidade, v_custo_unitario,
        v_saldo_anterior, v_saldo_posterior,
        p_referencia_tipo, p_referencia_id, p_motivo,
        auth.uid()
    )
    RETURNING id INTO v_mov_id;

    -- Atualiza estoque do material (exceto RESERVA que já foi tratada acima)
    IF p_tipo != 'RESERVA' THEN
        UPDATE public.materiais
        SET
            estoque_atual = v_saldo_posterior,
            custo_medio = v_novo_custo_medio
        WHERE id = p_material_id;
    END IF;

    RETURN v_mov_id;
END;
$$;

-- ─── TABELA: orcamentos ───────────────────────────────────────────────────────

CREATE SEQUENCE IF NOT EXISTS seq_orcamento_numero START 1;

CREATE TABLE public.orcamentos (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero                  TEXT NOT NULL UNIQUE,
    cliente_id              UUID NOT NULL REFERENCES public.clientes(id),
    status                  orcamento_status NOT NULL DEFAULT 'RASCUNHO',
    validade_dias           INTEGER NOT NULL DEFAULT 15,
    data_validade           DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '15 days'),
    subtotal                NUMERIC(15,4) NOT NULL DEFAULT 0,
    desconto                NUMERIC(15,4) NOT NULL DEFAULT 0,
    total                   NUMERIC(15,4) NOT NULL DEFAULT 0,
    observacoes             TEXT,
    condicoes_pagamento     TEXT,
    user_id                 UUID NOT NULL REFERENCES auth.users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.gerar_numero_orcamento()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.numero = 'ORC-' || TO_CHAR(now(), 'YYYY') || '-' || LPAD(nextval('seq_orcamento_numero')::text, 5, '0');
    RETURN NEW;
END;
$$;

CREATE TRIGGER orcamentos_numero BEFORE INSERT ON public.orcamentos
    FOR EACH ROW EXECUTE FUNCTION public.gerar_numero_orcamento();

CREATE TRIGGER orcamentos_updated_at BEFORE UPDATE ON public.orcamentos
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE INDEX idx_orcamentos_cliente ON public.orcamentos (cliente_id);
CREATE INDEX idx_orcamentos_status ON public.orcamentos (status);

ALTER TABLE public.orcamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orcamentos: autenticados" ON public.orcamentos
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.orcamento_itens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    orcamento_id    UUID NOT NULL REFERENCES public.orcamentos(id) ON DELETE CASCADE,
    descricao       TEXT NOT NULL,
    quantidade      NUMERIC(15,4) NOT NULL DEFAULT 1,
    unidade         TEXT NOT NULL DEFAULT 'UN',
    preco_unitario  NUMERIC(15,4) NOT NULL DEFAULT 0,
    desconto_item   NUMERIC(15,4) NOT NULL DEFAULT 0,
    total_item      NUMERIC(15,4) NOT NULL GENERATED ALWAYS AS (
                        quantidade * preco_unitario * (1 - desconto_item / 100)
                    ) STORED,
    custo_estimado  NUMERIC(15,4) NOT NULL DEFAULT 0,
    margem_estimada NUMERIC(15,4) NOT NULL DEFAULT 0,
    ordem           INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.orcamento_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orcamento_itens: autenticados" ON public.orcamento_itens
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ─── TABELA: pedidos ──────────────────────────────────────────────────────────

CREATE SEQUENCE IF NOT EXISTS seq_pedido_numero START 1;

CREATE TABLE public.pedidos (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero                  TEXT NOT NULL UNIQUE,
    orcamento_id            UUID REFERENCES public.orcamentos(id),
    cliente_id              UUID NOT NULL REFERENCES public.clientes(id),
    status                  pedido_status NOT NULL DEFAULT 'CONFIRMADO',
    data_entrega_prevista   DATE,
    subtotal                NUMERIC(15,4) NOT NULL DEFAULT 0,
    desconto                NUMERIC(15,4) NOT NULL DEFAULT 0,
    total                   NUMERIC(15,4) NOT NULL DEFAULT 0,
    total_custo             NUMERIC(15,4) NOT NULL DEFAULT 0,
    lucro_bruto             NUMERIC(15,4) GENERATED ALWAYS AS (total - total_custo) STORED,
    observacoes             TEXT,
    user_id                 UUID NOT NULL REFERENCES auth.users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.gerar_numero_pedido()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.numero = 'PED-' || TO_CHAR(now(), 'YYYY') || '-' || LPAD(nextval('seq_pedido_numero')::text, 5, '0');
    RETURN NEW;
END;
$$;

CREATE TRIGGER pedidos_numero BEFORE INSERT ON public.pedidos
    FOR EACH ROW EXECUTE FUNCTION public.gerar_numero_pedido();

CREATE TRIGGER pedidos_updated_at BEFORE UPDATE ON public.pedidos
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pedidos: autenticados" ON public.pedidos
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.pedido_itens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pedido_id       UUID NOT NULL REFERENCES public.pedidos(id) ON DELETE CASCADE,
    descricao       TEXT NOT NULL,
    quantidade      NUMERIC(15,4) NOT NULL DEFAULT 1,
    unidade         TEXT NOT NULL DEFAULT 'UN',
    preco_unitario  NUMERIC(15,4) NOT NULL DEFAULT 0,
    desconto_item   NUMERIC(15,4) NOT NULL DEFAULT 0,
    total_item      NUMERIC(15,4) NOT NULL GENERATED ALWAYS AS (
                        quantidade * preco_unitario * (1 - desconto_item / 100)
                    ) STORED,
    custo_estimado  NUMERIC(15,4) NOT NULL DEFAULT 0,
    ordem           INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.pedido_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pedido_itens: autenticados" ON public.pedido_itens
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ─── TABELA: ordens_producao ──────────────────────────────────────────────────

CREATE SEQUENCE IF NOT EXISTS seq_op_numero START 1;

CREATE TABLE public.ordens_producao (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    numero                  TEXT NOT NULL UNIQUE,
    pedido_id               UUID NOT NULL REFERENCES public.pedidos(id),
    status                  op_status NOT NULL DEFAULT 'PENDENTE',
    data_inicio_prevista    TIMESTAMPTZ,
    data_fim_prevista       TIMESTAMPTZ,
    data_inicio_real        TIMESTAMPTZ,
    data_fim_real           TIMESTAMPTZ,
    observacoes             TEXT,
    user_id                 UUID NOT NULL REFERENCES auth.users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.gerar_numero_op()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.numero = 'OP-' || TO_CHAR(now(), 'YYYY') || '-' || LPAD(nextval('seq_op_numero')::text, 5, '0');
    RETURN NEW;
END;
$$;

CREATE TRIGGER ops_numero BEFORE INSERT ON public.ordens_producao
    FOR EACH ROW EXECUTE FUNCTION public.gerar_numero_op();

CREATE TRIGGER ops_updated_at BEFORE UPDATE ON public.ordens_producao
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.ordens_producao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ops: autenticados" ON public.ordens_producao
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ─── TABELA: op_trabalhos ─────────────────────────────────────────────────────

CREATE TABLE public.op_trabalhos (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    op_id               UUID NOT NULL REFERENCES public.ordens_producao(id) ON DELETE CASCADE,
    impressora_id       UUID NOT NULL REFERENCES public.impressoras(id),
    descricao           TEXT NOT NULL,
    status              trabalho_status NOT NULL DEFAULT 'AGUARDANDO',
    area_m2             NUMERIC(15,4) NOT NULL DEFAULT 0,
    tempo_estimado_min  INTEGER NOT NULL DEFAULT 0,
    tempo_real_min      INTEGER,
    custo_estimado      NUMERIC(15,4) NOT NULL DEFAULT 0,
    custo_real          NUMERIC(15,4),
    perda_m2            NUMERIC(15,4) NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.op_trabalhos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "op_trabalhos: autenticados" ON public.op_trabalhos
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER op_trabalhos_updated_at BEFORE UPDATE ON public.op_trabalhos
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: contas_receber ───────────────────────────────────────────────────

CREATE TABLE public.contas_receber (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pedido_id           UUID REFERENCES public.pedidos(id),
    cliente_id          UUID NOT NULL REFERENCES public.clientes(id),
    descricao           TEXT NOT NULL,
    valor               NUMERIC(15,4) NOT NULL CHECK (valor > 0),
    valor_recebido      NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (valor_recebido >= 0),
    data_vencimento     DATE NOT NULL,
    data_recebimento    DATE,
    status              conta_status NOT NULL DEFAULT 'ABERTA',
    observacoes         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.contas_receber ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contas_receber: autenticados" ON public.contas_receber
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER cr_updated_at BEFORE UPDATE ON public.contas_receber
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: contas_pagar ─────────────────────────────────────────────────────

CREATE TABLE public.contas_pagar (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fornecedor_id       UUID REFERENCES public.fornecedores(id),
    descricao           TEXT NOT NULL,
    valor               NUMERIC(15,4) NOT NULL CHECK (valor > 0),
    valor_pago          NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (valor_pago >= 0),
    data_vencimento     DATE NOT NULL,
    data_pagamento      DATE,
    status              conta_status NOT NULL DEFAULT 'ABERTA',
    categoria           TEXT,
    observacoes         TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.contas_pagar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contas_pagar: autenticados" ON public.contas_pagar
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER cp_updated_at BEFORE UPDATE ON public.contas_pagar
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ─── TABELA: lancamentos_financeiros ──────────────────────────────────────────
-- APPEND-ONLY: imutável após inserção

CREATE TABLE public.lancamentos_financeiros (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tipo                lancamento_tipo NOT NULL,
    descricao           TEXT NOT NULL,
    valor               NUMERIC(15,4) NOT NULL,
    data_lancamento     DATE NOT NULL DEFAULT CURRENT_DATE,
    referencia_tipo     TEXT,
    referencia_id       UUID,
    user_id             UUID NOT NULL REFERENCES auth.users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE RULE lancamentos_no_update AS ON UPDATE TO public.lancamentos_financeiros DO INSTEAD NOTHING;
CREATE RULE lancamentos_no_delete AS ON DELETE TO public.lancamentos_financeiros DO INSTEAD NOTHING;

ALTER TABLE public.lancamentos_financeiros ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lancamentos: autenticados leem" ON public.lancamentos_financeiros
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "lancamentos: autenticados inserem" ON public.lancamentos_financeiros
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ─── TABELA: historico_precos ─────────────────────────────────────────────────
-- Snapshot imutável de preço/custo no momento da venda

CREATE TABLE public.historico_precos (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    referencia_tipo TEXT NOT NULL,  -- 'PEDIDO_ITEM', 'ORCAMENTO_ITEM', etc.
    referencia_id   UUID NOT NULL,
    campo           TEXT NOT NULL,
    valor_anterior  NUMERIC(15,4),
    valor_novo      NUMERIC(15,4) NOT NULL,
    motivo          TEXT,
    user_id         UUID NOT NULL REFERENCES auth.users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE RULE hp_no_update AS ON UPDATE TO public.historico_precos DO INSTEAD NOTHING;
CREATE RULE hp_no_delete AS ON DELETE TO public.historico_precos DO INSTEAD NOTHING;

ALTER TABLE public.historico_precos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "historico_precos: autenticados" ON public.historico_precos
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ─── TABELA: audit_log ───────────────────────────────────────────────────────
-- Log imutável de todas as operações críticas

CREATE TABLE public.audit_log (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tabela          TEXT NOT NULL,
    operacao        TEXT NOT NULL,  -- INSERT, UPDATE, DELETE, etc.
    registro_id     TEXT NOT NULL,
    dados_antes     JSONB,
    dados_depois    JSONB,
    user_id         UUID REFERENCES auth.users(id),
    ip              TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE RULE audit_no_update AS ON UPDATE TO public.audit_log DO INSTEAD NOTHING;
CREATE RULE audit_no_delete AS ON DELETE TO public.audit_log DO INSTEAD NOTHING;

CREATE INDEX idx_audit_tabela ON public.audit_log (tabela, created_at DESC);
CREATE INDEX idx_audit_registro ON public.audit_log (registro_id);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_log: somente admin lê" ON public.audit_log
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN')
    );
CREATE POLICY "audit_log: sistema insere" ON public.audit_log
    FOR INSERT WITH CHECK (true);

-- ─── VIEW: v_estoque_posicao ──────────────────────────────────────────────────

CREATE OR REPLACE VIEW public.v_estoque_posicao AS
SELECT
    m.id,
    m.codigo,
    m.nome,
    m.categoria,
    m.unidade,
    m.estoque_atual,
    m.estoque_minimo,
    m.estoque_maximo,
    m.estoque_reservado,
    (m.estoque_atual - m.estoque_reservado) AS estoque_disponivel,
    m.custo_medio,
    (m.estoque_atual * m.custo_medio) AS valor_em_estoque,
    CASE
        WHEN m.estoque_atual <= 0 THEN 'SEM_ESTOQUE'
        WHEN m.estoque_atual < m.estoque_minimo THEN 'ABAIXO_MINIMO'
        WHEN m.estoque_maximo IS NOT NULL AND m.estoque_atual > m.estoque_maximo THEN 'ACIMA_MAXIMO'
        ELSE 'OK'
    END AS situacao
FROM public.materiais m
WHERE m.ativo = true;

-- ─── VIEW: v_dashboard_financeiro ────────────────────────────────────────────

CREATE OR REPLACE VIEW public.v_dashboard_financeiro AS
SELECT
    DATE_TRUNC('month', data_vencimento) AS mes,
    SUM(CASE WHEN tipo = 'RECEITA' THEN valor ELSE 0 END) AS total_receita,
    SUM(CASE WHEN tipo = 'DESPESA' THEN valor ELSE 0 END) AS total_despesa,
    SUM(CASE WHEN tipo = 'RECEITA' THEN valor ELSE -valor END) AS saldo_mes
FROM (
    SELECT data_vencimento::date, 'RECEITA' AS tipo, valor FROM public.contas_receber WHERE status = 'PAGA'
    UNION ALL
    SELECT data_vencimento::date, 'DESPESA' AS tipo, valor FROM public.contas_pagar WHERE status = 'PAGA'
) AS movimentos
GROUP BY DATE_TRUNC('month', data_vencimento)
ORDER BY mes DESC;
