const { getSupabaseAdminClient } = require('./supabase-client.cjs');

/**
 * Uso:
 *   node scripts/criar_usuario.cjs "Nome Completo" "email@dominio.com" "Senha@123" "OPERADOR"
 *
 * Roles válidas: ADMIN | OPERADOR | FINANCEIRO | VISUALIZADOR
 */
async function criarUsuario() {
  const [, , nome, email, password, roleArg] = process.argv;
  const role = (roleArg || 'OPERADOR').toUpperCase();
  const rolesValidas = ['ADMIN', 'OPERADOR', 'FINANCEIRO', 'VISUALIZADOR'];

  if (!nome || !email || !password) {
    console.log('Uso: node scripts/criar_usuario.cjs "Nome" "email@dominio.com" "Senha123" [ROLE]');
    console.log('Roles válidas:', rolesValidas.join(', '));
    process.exit(1);
  }

  if (!rolesValidas.includes(role)) {
    console.error(`Role inválida: ${role}. Use uma de: ${rolesValidas.join(', ')}`);
    process.exit(1);
  }

  const supabase = getSupabaseAdminClient();

  const { data, error } = await supabase.auth.admin.createUser({
    email: email.trim().toLowerCase(),
    password,
    email_confirm: true,
    user_metadata: {
      nome: nome.trim(),
      role,
    },
  });

  if (error) {
    console.error('Erro ao criar usuário:', error.message);
    process.exit(1);
  }

  console.log('Usuário criado e confirmado com sucesso!');
  console.log({
    id: data.user.id,
    nome: nome.trim(),
    email: data.user.email,
    role,
  });
}

criarUsuario().catch((err) => {
  console.error('Erro inesperado:', err.message);
  process.exit(1);
});
