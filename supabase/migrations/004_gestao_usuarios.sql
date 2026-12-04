-- ============================================================
-- MIGRATION 004 — Gestão de Usuários & Correção de RLS Profiles
-- CLA MAKER LAB GESTÃO 360°
-- ============================================================
-- Execute este script UMA VEZ no SQL Editor do Supabase para:
-- 1. Corrigir o erro "infinite recursion detected in policy for relation profiles"
-- 2. Permitir que Administradores listem, editem e criem usuários direto pelo sistema
-- 3. Eliminar o erro "email rate limit exceeded" (429) e liberar login imediato

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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
DROP POLICY IF EXISTS "profiles: autenticados leem proprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: usuario atualiza proprio perfil" ON public.profiles;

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

-- 3. RPC para criar usuário completo (auth.users + auth.identities + public.profiles)
--    Sem enviar e-mail (zero rate limit 429) e com acesso imediato liberado!
CREATE OR REPLACE FUNCTION public.admin_criar_usuario(
  p_nome  TEXT,
  p_email TEXT,
  p_senha TEXT,
  p_role  user_role DEFAULT 'OPERADOR'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_email       TEXT := lower(trim(p_email));
  v_nome        TEXT := trim(p_nome);
  v_user_id     UUID := gen_random_uuid();
  v_pass_hash   TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem gerar novos usuários.';
  END IF;

  IF length(v_nome) < 2 THEN
    RAISE EXCEPTION 'Informe o nome completo do usuário.';
  END IF;

  IF v_email = '' OR position('@' IN v_email) = 0 THEN
    RAISE EXCEPTION 'Informe um e-mail válido.';
  END IF;

  IF length(p_senha) < 6 THEN
    RAISE EXCEPTION 'A senha deve conter no mínimo 6 caracteres.';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Este e-mail já está cadastrado no sistema.';
  END IF;

  v_pass_hash := crypt(p_senha, gen_salt('bf'));

  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    v_email,
    v_pass_hash,
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nome', v_nome, 'role', p_role::text, 'email_verified', true),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', v_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  );

  INSERT INTO public.profiles (id, email, nome, role, ativo)
  VALUES (v_user_id, v_email, v_nome, p_role, true)
  ON CONFLICT (id) DO UPDATE
    SET nome = EXCLUDED.nome,
        role = EXCLUDED.role,
        ativo = true,
        updated_at = now();

  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_criar_usuario(TEXT, TEXT, TEXT, user_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_criar_usuario(TEXT, TEXT, TEXT, user_role) TO authenticated;

-- 4. RPC para redefinir a senha de um usuário existente
CREATE OR REPLACE FUNCTION public.admin_alterar_senha_usuario(
  p_user_id    UUID,
  p_nova_senha TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar senhas.';
  END IF;

  IF length(p_nova_senha) < 6 THEN
    RAISE EXCEPTION 'A nova senha deve conter no mínimo 6 caracteres.';
  END IF;

  UPDATE auth.users
     SET encrypted_password = crypt(p_nova_senha, gen_salt('bf')),
         email_confirmed_at = COALESCE(email_confirmed_at, now()),
         updated_at = now()
   WHERE id = p_user_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_alterar_senha_usuario(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_alterar_senha_usuario(UUID, TEXT) TO authenticated;
