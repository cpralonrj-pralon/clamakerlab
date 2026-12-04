-- ============================================================
-- MIGRATION 004 — Gestão de Usuários & Correção de RLS Profiles
-- CLA MAKER LAB GESTÃO 360°
-- ============================================================
-- Execute este script no SQL Editor do Supabase para:
-- 1. Corrigir a recursão infinita na policy de public.profiles
-- 2. Permitir que Administradores listem e gerenciem todos os usuários
-- 3. Permitir confirmação imediata de e-mail para usuários gerados por Admins

-- 1. Função auxiliar SECURITY DEFINER para checar se o usuário logado é ADMIN sem recursão
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'ADMIN'
      AND ativo = true
  );
$$;

-- 2. Recria as policies de public.profiles sem recursão infinita
DROP POLICY IF EXISTS "profiles: usuário lê próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: admin lê todos" ON public.profiles;
DROP POLICY IF EXISTS "profiles: usuário atualiza próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: admin gerencia todos" ON public.profiles;

CREATE POLICY "profiles: autenticados leem proprio perfil"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles: usuario atualiza proprio perfil"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles: admin gerencia todos"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. RPC para confirmar automaticamente o e-mail de um novo usuário gerado por um ADMIN
CREATE OR REPLACE FUNCTION public.admin_confirmar_email_usuario(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem confirmar usuários.';
  END IF;

  UPDATE auth.users
     SET email_confirmed_at = COALESCE(email_confirmed_at, now()),
         updated_at = now()
   WHERE id = p_user_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_confirmar_email_usuario(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_confirmar_email_usuario(UUID) TO authenticated;
