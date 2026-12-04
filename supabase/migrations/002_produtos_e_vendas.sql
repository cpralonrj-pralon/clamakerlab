-- ============================================================
-- MIGRATION 002 — Otimização: Catálogo de Produtos e Fluxo de Vendas
-- CLA MAKER LAB GESTÃO 360°
-- ============================================================

-- ─── TABELA: produtos ────────────────────────────────────────────────────────
-- Produtos finais e serviços prontos para venda direta

CREATE TABLE IF NOT EXISTS public.produtos (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    codigo          TEXT UNIQUE,
    nome            TEXT NOT NULL,
    descricao       TEXT,
    categoria       TEXT NOT NULL DEFAULT 'Geral',
    unidade         TEXT NOT NULL DEFAULT 'UN',
    preco_venda     NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (preco_venda >= 0),
    preco_custo     NUMERIC(15,4) NOT NULL DEFAULT 0 CHECK (preco_custo >= 0),
    lucro_estimado  NUMERIC(15,4) GENERATED ALWAYS AS (preco_venda - preco_custo) STORED,
    ativo           BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_produtos_nome ON public.produtos (nome);
CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON public.produtos (categoria);

ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "produtos: autenticados leem" ON public.produtos
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "produtos: autenticados escrevem" ON public.produtos
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER produtos_updated_at BEFORE UPDATE ON public.produtos
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Sequência para código automático de produto (PROD-00001)
CREATE SEQUENCE IF NOT EXISTS seq_produto_codigo START 1;

CREATE OR REPLACE FUNCTION public.gerar_codigo_produto()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.codigo IS NULL OR NEW.codigo = '' THEN
        NEW.codigo = 'PRD-' || LPAD(nextval('seq_produto_codigo')::text, 5, '0');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS produtos_codigo ON public.produtos;
CREATE TRIGGER produtos_codigo BEFORE INSERT ON public.produtos
    FOR EACH ROW EXECUTE FUNCTION public.gerar_codigo_produto();

-- ─── AJUSTES NA TABELA: pedidos ──────────────────────────────────────────────
-- Permitir vincular forma de pagamento e flexibilizar cliente avulso

ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS forma_pagamento TEXT DEFAULT 'PIX';
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS status_pagamento TEXT DEFAULT 'PAGO';
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS data_venda DATE DEFAULT CURRENT_DATE;

-- Inserir cliente padrão 'Consumidor Final / Balcão' se não existir
INSERT INTO public.clientes (id, tipo, nome, status, observacoes)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'PF',
    'Consumidor Final (Balcão)',
    'ATIVO',
    'Cliente padrão para vendas rápidas sem cadastro prévio'
)
ON CONFLICT (id) DO NOTHING;
