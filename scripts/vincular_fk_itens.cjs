const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

async function vincularFk() {
  console.log('🔗 Verificando e vinculando produto_id aos 46 itens...');

  const { data: produtos } = await supabase.from('produtos').select('id, nome');
  const mapa = {};
  produtos.forEach((p) => {
    mapa[p.nome.trim().toLowerCase()] = p.id;
  });

  const { data: itens, error } = await supabase.from('pedido_itens').select('id, descricao, produto_id');
  if (error) {
    console.error('Coluna produto_id ainda não existe. Execute o SQL no Supabase primeiro!');
    return;
  }

  let vinculados = 0;
  for (const item of itens) {
    const prodId = mapa[item.descricao.trim().toLowerCase()];
    if (prodId && item.produto_id !== prodId) {
      await supabase.from('pedido_itens').update({ produto_id: prodId }).eq('id', item.id);
      vinculados++;
    }
  }

  console.log(`✅ ${vinculados} itens atualizados com o produto_id correspondente!`);
}

vincularFk().catch(console.error);
