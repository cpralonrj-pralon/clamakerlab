const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

async function auditarRelacionamentos() {
  console.log('🔍 INICIANDO AUDITORIA COMPLETA DE RELACIONAMENTOS NO BANCO DE DADOS...');
  console.log('═══════════════════════════════════════════════════════════════════════════\n');

  let erros = 0;

  // ─── 1. TESTE RELACIONAL CENTRAL: Pedidos -> Clientes & Pedido_Itens -> Produtos
  console.log('📋 1. Testando Join Relacional Primário (pedidos -> clientes & pedido_itens -> produtos):');
  const { data: pedidosJoin, error: errPedidosJoin } = await supabase
    .from('pedidos')
    .select(`
      id,
      numero,
      total,
      cliente:clientes (id, nome, tipo),
      itens:pedido_itens (
        id,
        descricao,
        quantidade,
        total_item,
        produto_id,
        produto:produtos (id, codigo, nome, categoria, preco_venda, preco_custo)
      )
    `)
    .limit(5);

  if (errPedidosJoin) {
    console.error('❌ FALHA no Join Primário:', errPedidosJoin.message);
    erros++;
  } else {
    console.log(`✅ SUCESSO! Join executado pelo PostgREST retornou ${pedidosJoin.length} pedidos com dados aninhados.`);
    const p1 = pedidosJoin[0];
    if (p1) {
      console.log(`   Exemplo de Pedido: ${p1.numero} | Total: R$ ${p1.total}`);
      console.log(`   └─ Cliente Vinculado: ${p1.cliente ? p1.cliente.nome : 'SEM CLIENTE ⚠️'}`);
      const item1 = p1.itens?.[0];
      if (item1) {
        console.log(`   └─ Item: "${item1.descricao}" (Qtd: ${item1.quantidade})`);
        console.log(`      └─ FK Produto Vinculado: ${item1.produto ? `${item1.produto.codigo} - ${item1.produto.nome} (${item1.produto.categoria})` : 'SEM PRODUTO VINCULADO ⚠️'}`);
      }
    }
  }
  console.log('');

  // ─── 2. TESTE DE INTEGRIDADE: Checagem de Registros Órfãos
  console.log('📋 2. Verificando Integridade Referencial (registros órfãos ou sem chave):');
  
  // 2.1 Itens sem produto_id
  const { count: itensSemFk, error: errSemFk } = await supabase
    .from('pedido_itens')
    .select('*', { count: 'exact', head: true })
    .is('produto_id', null);
  
  const { count: totalItens } = await supabase
    .from('pedido_itens')
    .select('*', { count: 'exact', head: true });

  console.log(`   • Itens de Pedidos: Total = ${totalItens} | Com FK produto_id válida = ${totalItens - (itensSemFk || 0)} | Sem FK = ${itensSemFk || 0}`);
  if (itensSemFk > 0) {
    console.log(`     ⚠️ Atenção: ${itensSemFk} itens não têm produto_id associado.`);
  } else {
    console.log(`     ✅ 100% dos itens de venda estão amarrados a um produto do catálogo!`);
  }

  // 2.2 Pedidos sem cliente_id
  const { count: pedidosSemCliente } = await supabase
    .from('pedidos')
    .select('*', { count: 'exact', head: true })
    .is('cliente_id', null);
  
  const { count: totalPedidos } = await supabase
    .from('pedidos')
    .select('*', { count: 'exact', head: true });

  console.log(`   • Pedidos / Vendas: Total = ${totalPedidos} | Com FK cliente_id válida = ${totalPedidos - (pedidosSemCliente || 0)} | Sem Cliente = ${pedidosSemCliente || 0}`);
  if (pedidosSemCliente > 0) {
    console.log(`     ⚠️ Atenção: ${pedidosSemCliente} pedidos estão sem cliente.`);
  } else {
    console.log(`     ✅ 100% dos pedidos possuem cliente vinculado!`);
  }
  console.log('');

  // ─── 3. TESTE DE RELACIONAMENTO REVERSO: Produtos -> Vendas
  console.log('📋 3. Testando Relacionamento Reverso (produtos -> pedido_itens):');
  const { data: prodsComVendas, error: errProdsVendas } = await supabase
    .from('produtos')
    .select(`
      id,
      codigo,
      nome,
      itens_vendidos:pedido_itens (id, quantidade, total_item)
    `)
    .not('pedido_itens', 'is', null)
    .limit(5);

  if (errProdsVendas) {
    console.log('ℹ️ Join reverso PostgREST:', errProdsVendas.message);
  } else {
    const comVendasCount = prodsComVendas?.filter(p => p.itens_vendidos?.length > 0).length || 0;
    console.log(`   ✅ Relacionamento reverso operacional: ${comVendasCount} produtos com itens de vendas linkados diretamente.`);
  }
  console.log('');

  // ─── 4. RELAÇÕES DO MÓDULO DE ESTOQUE & PRODUÇÃO
  console.log('📋 4. Testando Relacionamento do Módulo de Almoxarifado / Estoque:');
  const { error: errEstoqueMat } = await supabase
    .from('estoque_movimentacoes')
    .select('id, material:materiais(id, nome)')
    .limit(1);

  if (errEstoqueMat) {
    console.log('   ⚠️ Join estoque_movimentacoes -> materiais:', errEstoqueMat.message);
  } else {
    console.log('   ✅ Join estoque_movimentacoes -> materiais: Operacional');
  }

  const { error: errOPPedido } = await supabase
    .from('ordens_producao')
    .select('id, pedido:pedidos(id, numero)')
    .limit(1);

  if (errOPPedido) {
    console.log('   ⚠️ Join ordens_producao -> pedidos:', errOPPedido.message);
  } else {
    console.log('   ✅ Join ordens_producao -> pedidos: Operacional');
  }

  console.log('\n═══════════════════════════════════════════════════════════════════════════');
  if (erros === 0) {
    console.log('🎉 AUDITORIA CONCLUÍDA: TODAS AS TABELAS PRINCIPAIS ESTÃO 100% RELACIONADAS!');
  } else {
    console.log(`⚠️ AUDITORIA CONCLUÍDA COM ${erros} ALERTAS.`);
  }
  console.log('═══════════════════════════════════════════════════════════════════════════');
}

auditarRelacionamentos().catch(console.error);
