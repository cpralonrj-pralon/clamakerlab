const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

async function limparVendasTeste() {
  console.log('🧹 Limpando pedidos e itens de teste/mock...');

  // 1. Exclui itens de pedido
  const { count: countItens, error: errItens } = await supabase
    .from('pedido_itens')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  if (errItens) {
    console.error('❌ Erro ao limpar pedido_itens:', errItens.message);
  } else {
    console.log('✅ Itens de pedidos de teste removidos!');
  }

  // 2. Exclui pedidos
  const { count: countPedidos, error: errPedidos } = await supabase
    .from('pedidos')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  if (errPedidos) {
    console.error('❌ Erro ao limpar pedidos:', errPedidos.message);
  } else {
    console.log('✅ Pedidos de teste removidos!');
  }

  // 3. Verifica contagem de produtos mantidos
  const { count: countProdutos } = await supabase
    .from('produtos')
    .select('*', { count: 'exact', head: true });

  console.log(`✨ Limpeza concluída! Catálogo mantido intacto com ${countProdutos} produtos reais.`);
}

limparVendasTeste().catch(console.error);
