import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  UserPlus, ShieldCheck, Users, Search, RefreshCw, KeyRound,
  Copy, Check, Eye, EyeOff, Sparkles, UserCheck, UserX, Edit2,
  AlertTriangle, Mail, Lock, User, ExternalLink
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/hooks/useToast'
import { formatDate, cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Profile, UserRole } from '@/types/database'

const ROLE_CONFIG: Record<
  UserRole,
  { label: string; descricao: string; badgeClass: string }
> = {
  ADMIN: {
    label: 'Administrador',
    descricao: 'Acesso total ao sistema, finanças e gestão de usuários',
    badgeClass:
      'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-200 dark:border-orange-800',
  },
  OPERADOR: {
    label: 'Operador',
    descricao: 'Vendas, pedidos, produtos, clientes e controle de filamentos',
    badgeClass:
      'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800',
  },
  FINANCEIRO: {
    label: 'Financeiro',
    descricao: 'Dashboard, faturamento, vendas por cliente e precificação 3D',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
  },
  VISUALIZADOR: {
    label: 'Visualizador',
    descricao: 'Acesso somente leitura aos painéis e relatórios',
    badgeClass:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  },
}

const SQL_MIGRATION_004 = `CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'ADMIN' AND ativo = true);
$$;

DROP POLICY IF EXISTS "profiles: usuário lê próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: admin lê todos" ON public.profiles;
DROP POLICY IF EXISTS "profiles: usuário atualiza próprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: admin gerencia todos" ON public.profiles;
DROP POLICY IF EXISTS "profiles: autenticados leem proprio perfil" ON public.profiles;
DROP POLICY IF EXISTS "profiles: usuario atualiza proprio perfil" ON public.profiles;

CREATE POLICY "profiles: autenticados leem proprio perfil" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles: usuario atualiza proprio perfil" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles: admin gerencia todos" ON public.profiles
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.admin_criar_usuario(
  p_nome TEXT, p_email TEXT, p_senha TEXT, p_role user_role DEFAULT 'OPERADOR'
)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_nome TEXT := trim(p_nome);
  v_user_id UUID := gen_random_uuid();
  v_pass_hash TEXT;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Apenas administradores podem gerar novos usuários.'; END IF;
  IF length(v_nome) < 2 THEN RAISE EXCEPTION 'Informe o nome completo do usuário.'; END IF;
  IF v_email = '' OR position('@' IN v_email) = 0 THEN RAISE EXCEPTION 'Informe um e-mail válido.'; END IF;
  IF length(p_senha) < 6 THEN RAISE EXCEPTION 'A senha deve conter no mínimo 6 caracteres.'; END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN RAISE EXCEPTION 'Este e-mail já está cadastrado no sistema.'; END IF;

  v_pass_hash := crypt(p_senha, gen_salt('bf'));

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated',
    v_email, v_pass_hash, now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nome', v_nome, 'role', p_role::text, 'email_verified', true),
    now(), now(), '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), v_user_id, v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
  );

  INSERT INTO public.profiles (id, email, nome, role, ativo)
  VALUES (v_user_id, v_email, v_nome, p_role, true)
  ON CONFLICT (id) DO UPDATE SET nome = EXCLUDED.nome, role = EXCLUDED.role, ativo = true, updated_at = now();

  RETURN v_user_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_criar_usuario(TEXT, TEXT, TEXT, user_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_criar_usuario(TEXT, TEXT, TEXT, user_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_alterar_senha_usuario(p_user_id UUID, p_nova_senha TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Apenas administradores podem alterar senhas.'; END IF;
  IF length(p_nova_senha) < 6 THEN RAISE EXCEPTION 'A nova senha deve conter no mínimo 6 caracteres.'; END IF;
  UPDATE auth.users SET encrypted_password = crypt(p_nova_senha, gen_salt('bf')), email_confirmed_at = COALESCE(email_confirmed_at, now()), updated_at = now() WHERE id = p_user_id;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_alterar_senha_usuario(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_alterar_senha_usuario(UUID, TEXT) TO authenticated;`

export function gerarSenhaSegura(tamanho = 10): string {
  const maiusculas = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const minusculas = 'abcdefghijkmnopqrstuvwxyz'
  const numeros = '23456789'
  const simbolos = '@#$!&*'
  const todos = maiusculas + minusculas + numeros + simbolos

  const obrig = [
    maiusculas[Math.floor(Math.random() * maiusculas.length)],
    minusculas[Math.floor(Math.random() * minusculas.length)],
    numeros[Math.floor(Math.random() * numeros.length)],
    simbolos[Math.floor(Math.random() * simbolos.length)],
  ]

  while (obrig.length < tamanho) {
    obrig.push(todos[Math.floor(Math.random() * todos.length)])
  }

  for (let i = obrig.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[obrig[i], obrig[j]] = [obrig[j], obrig[i]]
  }

  return obrig.join('')
}

interface CredenciaisGeradas {
  nome: string
  email: string
  senha: string
  role: UserRole
}

export default function UsuariosPage() {
  const { toast } = useToast()
  const { user: currentUser, profile: currentProfile } = useAuthStore()

  const [usuarios, setUsuarios] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [precisaAtivarSql, setPrecisaAtivarSql] = useState(false)

  // Filtros
  const [busca, setBusca] = useState('')
  const [filtroRole, setFiltroRole] = useState<string>('todos')

  // Formulário de geração de novo usuário
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState(() => gerarSenhaSegura(10))
  const [role, setRole] = useState<UserRole>('OPERADOR')
  const [mostrarSenha, setMostrarSenha] = useState(true)
  const [gerando, setGerando] = useState(false)
  const [credenciaisRecentes, setCredenciaisRecentes] = useState<CredenciaisGeradas | null>(null)
  const [copiadoCreds, setCopiadoCreds] = useState(false)
  const [copiadoSql, setCopiadoSql] = useState(false)

  // Modal de edição rápida de usuário
  const [editandoUsuario, setEditandoUsuario] = useState<Profile | null>(null)
  const [editNome, setEditNome] = useState('')
  const [editRole, setEditRole] = useState<UserRole>('OPERADOR')
  const [editAtivo, setEditAtivo] = useState(true)
  const [editNovaSenha, setEditNovaSenha] = useState('')
  const [salvandoEdicao, setSalvandoEdicao] = useState(false)

  // URL do SQL Editor do projeto Supabase atual
  const supabaseSqlEditorUrl = useMemo(() => {
    const url = import.meta.env.VITE_SUPABASE_URL || ''
    const match = url.match(/https:\/\/([^.]+)\.supabase\.co/)
    return match ? `https://supabase.com/dashboard/project/${match[1]}/sql/new` : 'https://supabase.com/dashboard'
  }, [])

  const fetchUsuarios = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        if (error.message.toLowerCase().includes('infinite recursion')) {
          setPrecisaAtivarSql(true)
          if (currentUser) {
            setUsuarios([
              {
                id: currentUser.id,
                email: currentUser.email || '',
                nome:
                  currentProfile?.nome ||
                  (currentUser.user_metadata?.nome as string) ||
                  'Administrador CLA',
                role:
                  currentProfile?.role ||
                  ((currentUser.user_metadata?.role as UserRole) || 'ADMIN'),
                avatar_url: null,
                ativo: true,
                created_at: currentUser.created_at || new Date().toISOString(),
                updated_at: currentUser.updated_at || new Date().toISOString(),
              },
            ])
          }
        } else {
          toast({
            variant: 'destructive',
            title: 'Erro ao carregar usuários',
            description: error.message,
          })
        }
      } else {
        setPrecisaAtivarSql(false)
        setUsuarios((data as Profile[]) || [])
      }
    } finally {
      setLoading(false)
    }
  }, [toast, currentUser?.id])

  useEffect(() => {
    fetchUsuarios()
  }, [fetchUsuarios])

  // Gera usuário direto via RPC segura no PostgreSQL (zero limite de e-mail 429 e login imediato!)
  const handleGerarUsuario = async (e: React.FormEvent) => {
    e.preventDefault()

    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim().toLowerCase()

    if (nomeLimpo.length < 2) {
      toast({ variant: 'destructive', title: 'Informe o nome completo do usuário.' })
      return
    }
    if (!emailLimpo || !emailLimpo.includes('@')) {
      toast({ variant: 'destructive', title: 'Informe um endereço de e-mail válido.' })
      return
    }
    if (senha.length < 6) {
      toast({ variant: 'destructive', title: 'A senha deve conter no mínimo 6 caracteres.' })
      return
    }

    setGerando(true)
    try {
      const { error: rpcError } = await supabase.rpc('admin_criar_usuario', {
        p_nome: nomeLimpo,
        p_email: emailLimpo,
        p_senha: senha,
        p_role: role,
      })

      if (rpcError) {
        const msgLower = rpcError.message.toLowerCase()
        if (
          rpcError.code === 'PGRST202' ||
          msgLower.includes('could not find the function') ||
          msgLower.includes('infinite recursion')
        ) {
          setPrecisaAtivarSql(true)
          toast({
            variant: 'destructive',
            title: 'Ativação SQL pendente no Supabase',
            description:
              'Clique em "Copiar SQL de Ativação" no topo desta página e execute uma única vez no SQL Editor do Supabase para liberar a criação ilimitada de usuários.',
          })
          return
        }
        throw new Error(rpcError.message)
      }

      setCredenciaisRecentes({
        nome: nomeLimpo,
        email: emailLimpo,
        senha,
        role,
      })
      setCopiadoCreds(false)

      toast({
        title: 'Usuário gerado e liberado! 🎉',
        description: `${nomeLimpo} já pode fazer login imediatamente com o e-mail e senha criados.`,
      })

      setNome('')
      setEmail('')
      setSenha(gerarSenhaSegura(10))
      setRole('OPERADOR')

      await fetchUsuarios()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao gerar usuário',
        description: err.message || 'Não foi possível criar o usuário.',
      })
    } finally {
      setGerando(false)
    }
  }

  const handleCopiarCredenciais = async () => {
    if (!credenciaisRecentes) return
    const texto = [
      `🚀 Acesso ao Sistema CLA MAKER LAB — Gestão 360°`,
      `👤 Nome: ${credenciaisRecentes.nome}`,
      `🛡️ Perfil: ${ROLE_CONFIG[credenciaisRecentes.role].label}`,
      `📧 E-mail: ${credenciaisRecentes.email}`,
      `🔑 Senha: ${credenciaisRecentes.senha}`,
      `🌐 Link: ${window.location.origin}/login`,
    ].join('\n')

    await navigator.clipboard.writeText(texto)
    setCopiadoCreds(true)
    toast({ title: 'Credenciais copiadas! 📋', description: 'Pronto para enviar ao usuário.' })
    setTimeout(() => setCopiadoCreds(false), 3000)
  }

  const handleCopiarSql = async () => {
    await navigator.clipboard.writeText(SQL_MIGRATION_004)
    setCopiadoSql(true)
    toast({
      title: 'SQL copiado! 📋',
      description: 'Cole no SQL Editor do Supabase e clique em RUN. Depois clique em Atualizar Lista.',
    })
    setTimeout(() => setCopiadoSql(false), 4000)
  }

  const abrirEdicao = (u: Profile) => {
    setEditandoUsuario(u)
    setEditNome(u.nome)
    setEditRole(u.role)
    setEditAtivo(u.ativo)
    setEditNovaSenha('')
  }

  const handleSalvarEdicao = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editandoUsuario) return
    setSalvandoEdicao(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          nome: editNome.trim(),
          role: editRole,
          ativo: editAtivo,
        })
        .eq('id', editandoUsuario.id)

      if (error) throw error

      if (editNovaSenha.trim()) {
        if (editNovaSenha.trim().length < 6) {
          throw new Error('A nova senha deve ter no mínimo 6 caracteres.')
        }
        const { error: passErr } = await supabase.rpc('admin_alterar_senha_usuario', {
          p_user_id: editandoUsuario.id,
          p_nova_senha: editNovaSenha.trim(),
        })
        if (passErr) throw passErr
      }

      toast({
        title: 'Usuário atualizado!',
        description: editNovaSenha.trim()
          ? `Dados e nova senha de ${editNome.trim()} salvos com sucesso.`
          : `Permissões de ${editNome.trim()} salvas com sucesso.`,
      })
      setEditandoUsuario(null)
      fetchUsuarios()
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao atualizar usuário',
        description: err.message,
      })
    } finally {
      setSalvandoEdicao(false)
    }
  }

  const handleToggleAtivo = async (u: Profile) => {
    if (u.id === currentUser?.id) {
      toast({
        variant: 'destructive',
        title: 'Ação não permitida',
        description: 'Você não pode desativar o seu próprio usuário enquanto está conectado.',
      })
      return
    }

    const { error } = await supabase
      .from('profiles')
      .update({ ativo: !u.ativo })
      .eq('id', u.id)

    if (error) {
      toast({ variant: 'destructive', title: 'Erro ao alterar status', description: error.message })
    } else {
      toast({
        title: !u.ativo ? 'Usuário reativado' : 'Usuário desativado',
        description: `${u.nome} foi ${!u.ativo ? 'ativado' : 'desativado'}.`,
      })
      fetchUsuarios()
    }
  }

  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((u) => {
      const matchBusca =
        !busca.trim() ||
        u.nome.toLowerCase().includes(busca.toLowerCase()) ||
        u.email.toLowerCase().includes(busca.toLowerCase())
      const matchRole = filtroRole === 'todos' || u.role === filtroRole
      return matchBusca && matchRole
    })
  }, [usuarios, busca, filtroRole])

  const kpis = useMemo(() => {
    const total = usuarios.length
    const admins = usuarios.filter((u) => u.role === 'ADMIN').length
    const ativos = usuarios.filter((u) => u.ativo).length
    const inativos = total - ativos
    return { total, admins, ativos, inativos }
  }, [usuarios])

  return (
    <div className="space-y-6 pb-12">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-800/40">
              <ShieldCheck className="w-6 h-6" />
            </div>
            Usuários &amp; Acessos do Sistema
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gere novos usuários, crie senhas seguras e gerencie os perfis de acesso da CLA MAKER LAB.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchUsuarios}
          className="h-9 gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          Atualizar Lista
        </Button>
      </div>

      {/* Aviso de SQL pendente (exibe botão copiar + link direto para o SQL Editor do Supabase) */}
      {precisaAtivarSql && (
        <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-amber-900 dark:text-amber-200">
                Passo único obrigatório: ativar criação ilimitada de usuários no Supabase
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                1) Clique em <strong>Copiar SQL de Ativação</strong> → 2) Abra o <strong>SQL Editor do Supabase</strong>, cole e clique em <strong>RUN</strong> → 3) Clique em <strong>Atualizar Lista</strong>. Isso resolve a recursão da tabela <code>profiles</code> e elimina o limite de e-mails (erro 429).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={handleCopiarSql}
              className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold gap-1.5"
            >
              {copiadoSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiadoSql ? 'SQL Copiado!' : 'Copiar SQL de Ativação'}
            </Button>
            <a
              href={supabaseSqlEditorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-amber-400 bg-background text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
            >
              Abrir SQL Editor
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Total de Usuários</CardTitle>
            <Users className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.total}</div>
            <p className="text-xs text-muted-foreground mt-0.5">Contas registradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Administradores</CardTitle>
            <ShieldCheck className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{kpis.admins}</div>
            <p className="text-xs text-muted-foreground mt-0.5">Acesso total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Usuários Ativos</CardTitle>
            <UserCheck className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{kpis.ativos}</div>
            <p className="text-xs text-muted-foreground mt-0.5">Liberados para login</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">Inativos</CardTitle>
            <UserX className="w-4 h-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.inativos}</div>
            <p className="text-xs text-muted-foreground mt-0.5">Acesso suspenso</p>
          </CardContent>
        </Card>
      </div>

      {/* GRID PRINCIPAL: Formulário Gerar Usuário + Lista */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUNA ESQUERDA: Gerar Novo Usuário */}
        <Card className="lg:col-span-5 border-orange-200 dark:border-orange-900/50 shadow-sm">
          <CardHeader className="border-b border-border bg-gradient-to-r from-orange-50/60 to-transparent dark:from-orange-950/20">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-orange-500" />
              Gerar Novo Usuário
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Criação instantânea sem limite de e-mails e sem desconectar sua sessão.
            </p>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            <form onSubmit={handleGerarUsuario} className="space-y-4">
              {/* Nome */}
              <div className="space-y-1.5">
                <Label htmlFor="usr-nome" className="text-xs font-semibold">
                  Nome Completo *
                </Label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="usr-nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Maria Silva"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {/* E-mail */}
              <div className="space-y-1.5">
                <Label htmlFor="usr-email" className="text-xs font-semibold">
                  E-mail de Acesso *
                </Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="usr-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ex: maria@clamakerlab.com.br"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {/* Senha + Gerador */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="usr-senha" className="text-xs font-semibold">
                    Senha de Acesso *
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setSenha(gerarSenhaSegura(10))
                      setMostrarSenha(true)
                    }}
                    className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Gerar senha forte
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="usr-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="pl-9 pr-10 font-mono text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    title={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Perfil de Acesso */}
              <div className="space-y-1.5">
                <Label htmlFor="usr-role" className="text-xs font-semibold">
                  Perfil / Nível de Acesso *
                </Label>
                <select
                  id="usr-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {(Object.keys(ROLE_CONFIG) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_CONFIG[r].label} ({r})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground">
                  {ROLE_CONFIG[role].descricao}
                </p>
              </div>

              <Button
                type="submit"
                disabled={gerando}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20 h-10"
              >
                <KeyRound className="w-4 h-4 mr-1.5" />
                {gerando ? 'Gerando usuário...' : 'Gerar Usuário de Acesso'}
              </Button>
            </form>

            {/* Cartão com Credenciais Recém-Geradas */}
            {credenciaisRecentes && (
              <div className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Check className="w-4 h-4" />
                    Acesso Gerado e Liberado!
                  </span>
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full', ROLE_CONFIG[credenciaisRecentes.role].badgeClass)}>
                    {ROLE_CONFIG[credenciaisRecentes.role].label}
                  </span>
                </div>

                <div className="text-xs space-y-1 bg-background/80 rounded-lg p-3 border border-border font-mono">
                  <p>
                    <span className="text-muted-foreground">Nome: </span>
                    <strong className="text-foreground">{credenciaisRecentes.nome}</strong>
                  </p>
                  <p>
                    <span className="text-muted-foreground">E-mail: </span>
                    <strong className="text-foreground">{credenciaisRecentes.email}</strong>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Senha: </span>
                    <strong className="text-orange-600 dark:text-orange-400">{credenciaisRecentes.senha}</strong>
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleCopiarCredenciais}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {copiadoCreds ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1.5" />
                      Credenciais Copiadas!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1.5" />
                      Copiar E-mail e Senha para Enviar
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* COLUNA DIREITA: Lista de Usuários */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3 border-b border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold">Usuários Cadastrados</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {usuariosFiltrados.length} usuário(s) encontrado(s)
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Buscar por nome ou e-mail..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <select
                value={filtroRole}
                onChange={(e) => setFiltroRole(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none"
              >
                <option value="todos">Todos os Perfis</option>
                {(Object.keys(ROLE_CONFIG) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_CONFIG[r].label}
                  </option>
                ))}
              </select>
            </div>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs">
                <tr className="border-b border-border">
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Usuário</th>
                  <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Perfil</th>
                  <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-xs text-muted-foreground">
                      Carregando usuários...
                    </td>
                  </tr>
                ) : usuariosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-xs text-muted-foreground">
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                ) : (
                  usuariosFiltrados.map((u) => {
                    const isSelf = u.id === currentUser?.id
                    const cfg = ROLE_CONFIG[u.role] || ROLE_CONFIG.OPERADOR

                    return (
                      <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 font-bold text-xs flex items-center justify-center shrink-0 border border-orange-500/30">
                              {u.nome?.slice(0, 2).toUpperCase() || 'US'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-foreground text-sm truncate flex items-center gap-1.5">
                                {u.nome}
                                {isSelf && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-normal">
                                    Você
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                              <p className="text-[10px] text-muted-foreground/70">
                                Criado em {formatDate(u.created_at)}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3 text-center">
                          <span className={cn('inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold', cfg.badgeClass)}>
                            {cfg.label}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-center">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold',
                              u.ativo
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                            )}
                          >
                            {u.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => abrirEdicao(u)}
                              disabled={precisaAtivarSql}
                              className="h-7 text-xs px-2"
                              title="Editar nome, perfil ou redefinir senha"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-1" />
                              Editar
                            </Button>
                            {!isSelf && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleToggleAtivo(u)}
                                disabled={precisaAtivarSql}
                                className={cn(
                                  'h-7 text-xs px-2',
                                  u.ativo
                                    ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30'
                                    : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                                )}
                                title={u.ativo ? 'Desativar acesso' : 'Reativar acesso'}
                              >
                                {u.ativo ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Modal de Edição de Usuário */}
      {editandoUsuario && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditandoUsuario(null)} />
          <div className="relative bg-background rounded-xl shadow-2xl w-full max-w-md border border-border overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
              <div>
                <h3 className="font-bold text-foreground text-base">Editar Usuário</h3>
                <p className="text-xs text-muted-foreground">{editandoUsuario.email}</p>
              </div>
              <button
                onClick={() => setEditandoUsuario(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarEdicao} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Nome Completo</Label>
                <Input
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Perfil / Permissão</Label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {(Object.keys(ROLE_CONFIG) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_CONFIG[r].label} ({r})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Redefinir Senha (opcional)</Label>
                  <button
                    type="button"
                    onClick={() => setEditNovaSenha(gerarSenhaSegura(10))}
                    className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Gerar nova senha
                  </button>
                </div>
                <Input
                  type="text"
                  value={editNovaSenha}
                  onChange={(e) => setEditNovaSenha(e.target.value)}
                  placeholder="Deixe em branco para manter a senha atual"
                  className="font-mono text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  id="edit-ativo"
                  type="checkbox"
                  checked={editAtivo}
                  disabled={editandoUsuario.id === currentUser?.id}
                  onChange={(e) => setEditAtivo(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-orange-500"
                />
                <Label htmlFor="edit-ativo" className="text-xs cursor-pointer">
                  Usuário ativo (pode acessar o sistema)
                </Label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditandoUsuario(null)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={salvandoEdicao}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold"
                >
                  {salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
