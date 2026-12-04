-- ============================================================
-- MIGRATION 003 — Relacionamento Formal: Produtos e Itens de Venda
-- CLA MAKER LAB GESTÃO 360°
-- ============================================================

-- 1. Adiciona coluna de Chave Estrangeira produto_id em pedido_itens
ALTER TABLE public.pedido_itens 
ADD COLUMN IF NOT EXISTS produto_id UUID REFERENCES public.produtos(id) ON DELETE SET NULL;

-- 2. Índice para consultas rápidas de vendas por produto
CREATE INDEX IF NOT EXISTS idx_pedido_itens_produto_id ON public.pedido_itens(produto_id);

-- 3. Comentário descritivo da coluna
COMMENT ON COLUMN public.pedido_itens.produto_id IS 'Chave estrangeira vinculando o item de venda ao catálogo oficial de produtos da CLA MAKER LAB';
