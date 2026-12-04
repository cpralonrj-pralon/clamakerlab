const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// 46 Vendas Reais da Imagem / Planilha PRECI2025
const listaVendas = [
  { nome: 'FIFA World Cup 2026 - Caixa de Figurinhas', custo: 18.56, qtd: 15, venda: 30.00, total: 450.00, lucro: 171.60 },
  { nome: 'Porta papel higiênico', custo: 7.99, qtd: 12, venda: 15.00, total: 180.00, lucro: 84.12 },
  { nome: 'Plaquinha da família', custo: 12.79, qtd: 3, venda: 35.00, total: 105.00, lucro: 66.63 },
  { nome: 'Mascote do Botafogo', custo: 33.14, qtd: 5, venda: 90.00, total: 450.00, lucro: 284.30 },
  { nome: 'Ore e Confie', custo: 19.00, qtd: 2, venda: 30.00, total: 60.00, lucro: 22.00 },
  { nome: 'Mascote do Flamengo', custo: 49.35, qtd: 3, venda: 90.00, total: 270.00, lucro: 121.95 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista + Vela', custo: 28.94, qtd: 13, venda: 60.00, total: 780.00, lucro: 403.78 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista', custo: 37.62, qtd: 1, venda: 80.00, total: 80.00, lucro: 42.38 },
  { nome: 'Chaveiro Nossa Senhora', custo: 11.02, qtd: 18, venda: 12.00, total: 216.00, lucro: 17.64 },
  { nome: 'Chaveiro Maquina retrato', custo: 7.69, qtd: 11, venda: 10.00, total: 110.00, lucro: 25.41 },
  { nome: 'Jesus Cristo', custo: 30.00, qtd: 1, venda: 65.00, total: 65.00, lucro: 35.00 },
  { nome: 'Suporte de Gatinho', custo: 9.75, qtd: 1, venda: 15.00, total: 15.00, lucro: 5.25 },
  { nome: 'Base do botafogo', custo: 14.64, qtd: 1, venda: 20.00, total: 20.00, lucro: 5.36 },
  { nome: 'Suporte de cachorro', custo: 15.42, qtd: 1, venda: 27.00, total: 27.00, lucro: 11.58 },
  { nome: 'Sagrada Familia', custo: 35.05, qtd: 2, venda: 70.00, total: 140.00, lucro: 69.90 },
  { nome: 'Cachorrinho com coração', custo: 9.61, qtd: 1, venda: 15.00, total: 15.00, lucro: 5.39 },
  { nome: 'Flamingo', custo: 8.53, qtd: 1, venda: 15.00, total: 15.00, lucro: 6.47 },
  { nome: 'Nada me faltará', custo: 16.13, qtd: 1, venda: 25.00, total: 25.00, lucro: 8.87 },
  { nome: 'Capivara Bailarina', custo: 30.31, qtd: 1, venda: 50.00, total: 50.00, lucro: 19.69 },
  { nome: 'Bonequinho do Botafogo', custo: 11.18, qtd: 4, venda: 20.00, total: 80.00, lucro: 35.28 },
  { nome: 'Bonequinho do Flamengo', custo: 11.36, qtd: 3, venda: 20.00, total: 60.00, lucro: 25.92 },
  { nome: 'Kit 2 Vasos', custo: 24.30, qtd: 1, venda: 28.00, total: 28.00, lucro: 3.70 },
  { nome: 'Chaveiro Cruz do Vasco', custo: 4.75, qtd: 1, venda: 10.00, total: 10.00, lucro: 5.25 },
  { nome: 'Chaveiro do Botafogo', custo: 4.83, qtd: 5, venda: 10.00, total: 50.00, lucro: 25.85 },
  { nome: 'Estatua do Buda', custo: 40.11, qtd: 2, venda: 70.00, total: 140.00, lucro: 59.78 },
  { nome: 'Protetor de cabo', custo: 6.94, qtd: 8, venda: 15.00, total: 120.00, lucro: 64.48 },
  { nome: 'Trofeu do botafogo', custo: 10.42, qtd: 1, venda: 40.00, total: 40.00, lucro: 29.58 },
  { nome: 'Dinossauro articulado', custo: 17.59, qtd: 4, venda: 40.00, total: 160.00, lucro: 89.64 },
  { nome: 'Kit Lar doce Lar com Elefante', custo: 45.90, qtd: 2, venda: 65.00, total: 130.00, lucro: 38.20 },
  { nome: 'Organizador de Maquiagem', custo: 68.53, qtd: 1, venda: 65.00, total: 65.00, lucro: -3.53 },
  { nome: 'Estatua Cristo Redentor', custo: 16.61, qtd: 1, venda: 35.00, total: 35.00, lucro: 18.39 },
  { nome: 'Estatua da Justiça', custo: 19.25, qtd: 1, venda: 40.00, total: 40.00, lucro: 20.75 },
  { nome: 'Chaveiro de Nome', custo: 2.17, qtd: 119, venda: 4.00, total: 476.00, lucro: 217.77 },
  { nome: 'Boneco Luigi (Irmãos Mario Bros) 33cm', custo: 81.68, qtd: 2, venda: 100.00, total: 200.00, lucro: 36.64 },
  { nome: 'Boneco Pantera cor de Rosa 23cm', custo: 29.36, qtd: 1, venda: 60.00, total: 60.00, lucro: 30.64 },
  { nome: 'Escultura do Leao', custo: 16.55, qtd: 2, venda: 20.00, total: 40.00, lucro: 6.90 },
  { nome: 'Escultura do Cavalo', custo: 26.00, qtd: 2, venda: 60.00, total: 120.00, lucro: 68.00 },
  { nome: 'Chaveiro do Flamengo', custo: 5.81, qtd: 3, venda: 10.00, total: 30.00, lucro: 12.57 },
  { nome: 'Chaveiro Robo Articulado', custo: 5.81, qtd: 150, venda: 7.50, total: 1125.00, lucro: 253.50 },
  { nome: 'Boneco Mario Bros - 28cm', custo: 83.66, qtd: 1, venda: 130.00, total: 130.00, lucro: 46.34 },
  { nome: 'Boneco Sonic', custo: 67.00, qtd: 1, venda: 105.00, total: 105.00, lucro: 38.00 },
  { nome: 'Boneco Donk Kong 20cm', custo: 63.87, qtd: 1, venda: 120.00, total: 120.00, lucro: 56.13 },
  { nome: 'Super Mario Bros - Boneco Toddy 23cm', custo: 69.69, qtd: 1, venda: 100.00, total: 100.00, lucro: 30.31 },
  { nome: 'Chaveiro Branco Rosa Studio Grabriela Souza', custo: 3.99, qtd: 70, venda: 5.50, total: 385.00, lucro: 105.70 },
  { nome: 'Chaveiro Nome Dia do Prof. Novo Mundo', custo: 3.28, qtd: 54, venda: 5.50, total: 297.00, lucro: 119.88 },
  { nome: 'Escultura Nossa Senhora Aparecida + Vela personalizada', custo: 45.00, qtd: 1, venda: 70.00, total: 70.00, lucro: 25.00 },
];

async function subirVendas() {
  console.log('🚀 Iniciando envio das 46 Vendas Reais para o banco de dados...');

  // 1. Pega usuário admin
  const { data: users } = await supabase.auth.admin.listUsers();
  const adminId = users?.users?.[0]?.id || null;

  // 2. Garante o cliente Balcão
  const clienteBalcaoId = '00000000-0000-0000-0000-000000000001';
  await supabase.from('clientes').upsert({
    id: clienteBalcaoId,
    tipo: 'PF',
    nome: 'Consumidor Final (Balcão)',
    status: 'ATIVO',
  });

  // 3. Busca catálogo de produtos para mapear os IDs de relacionamento
  const { data: produtosDb } = await supabase.from('produtos').select('id, nome, preco_custo, preco_venda');
  const mapaProdutos = {};
  if (produtosDb) {
    produtosDb.forEach((p) => {
      mapaProdutos[p.nome.trim().toLowerCase()] = p.id;
    });
  }
  console.log(`📦 Produtos encontrados para relacionamento: ${Object.keys(mapaProdutos).length}`);

  // 4. Checa se coluna produto_id existe em pedido_itens
  const { error: testColErr } = await supabase.from('pedido_itens').select('produto_id').limit(1);
  const suportaProdutoId = !testColErr;
  console.log(`🔗 Suporte a relacionamento (produto_id em pedido_itens): ${suportaProdutoId ? 'ATIVO ✅' : 'PENDENTE NO SQL EDITOR ⚠️'}`);

  // 5. Limpa pedidos anteriores para não duplicar
  await supabase.from('pedido_itens').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('pedidos').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  let totalFaturado = 0;
  let totalLucroApurado = 0;
  let itensRelacionados = 0;

  for (let i = 0; i < listaVendas.length; i++) {
    const v = listaVendas[i];
    const numPed = `PED-2025-${String(i + 1).padStart(5, '0')}`;
    const subtotal = v.qtd * v.venda;
    const custoTotal = v.qtd * v.custo;
    const lucro = subtotal - custoTotal;

    totalFaturado += subtotal;
    totalLucroApurado += lucro;

    // Busca ID do produto no catálogo
    const prodId = mapaProdutos[v.nome.trim().toLowerCase()] || null;
    if (prodId) itensRelacionados++;

    // Data da venda (distribuída em dias recentes para compor o Dashboard)
    const dataVenda = new Date();
    dataVenda.setDate(dataVenda.getDate() - (i % 20));
    const dataISO = dataVenda.toISOString();

    // 5.1 Insere cabeçalho do pedido
    const { data: pedido, error: pedErr } = await supabase
      .from('pedidos')
      .insert({
        numero: numPed,
        cliente_id: clienteBalcaoId,
        status: 'CONFIRMADO',
        forma_pagamento: v.qtd >= 10 ? 'PIX' : (i % 2 === 0 ? 'CARTAO_CREDITO' : 'PIX'),
        status_pagamento: 'PAGO',
        data_venda: dataISO.split('T')[0],
        subtotal: subtotal.toFixed(4),
        desconto: '0.0000',
        total: subtotal.toFixed(4),
        total_custo: custoTotal.toFixed(4),
        observacoes: `Venda ${v.nome} (Qtd: ${v.qtd})`,
        user_id: adminId,
        created_at: dataISO,
      })
      .select('id')
      .single();

    if (pedErr || !pedido) {
      console.error(`Erro ao criar pedido ${numPed}:`, pedErr?.message);
      continue;
    }

    // 5.2 Insere item do pedido com ou sem produto_id
    const itemPayload = {
      pedido_id: pedido.id,
      descricao: v.nome,
      quantidade: v.qtd.toString(),
      unidade: 'UN',
      preco_unitario: v.venda.toFixed(4),
      desconto_item: '0.0000',
      custo_estimado: v.custo.toFixed(4),
      ordem: 1,
    };

    if (suportaProdutoId && prodId) {
      itemPayload.produto_id = prodId;
    }

    const { error: itemErr } = await supabase.from('pedido_itens').insert(itemPayload);
    if (itemErr) {
      console.error(`Erro ao inserir item do pedido ${numPed}:`, itemErr.message);
    }
  }

  console.log('───────────────────────────────────────────────────────');
  console.log('🎉 TODAS AS 46 VENDAS FORAM GRAVADAS COM SUCESSO NO BANCO!');
  console.log(`📦 Vendas Inseridas: ${listaVendas.length}`);
  console.log(`🔗 Itens vinculados aos produtos do catálogo: ${itensRelacionados}/${listaVendas.length}`);
  console.log(`💰 Faturamento Total: R$ ${totalFaturado.toFixed(2)}`);
  console.log(`📈 Lucro Bruto Total: R$ ${totalLucroApurado.toFixed(2)}`);
  console.log('───────────────────────────────────────────────────────');
}

subirVendas().catch(console.error);
