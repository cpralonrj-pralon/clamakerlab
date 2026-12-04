const fs = require('fs');
const path = require('path');
const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// ─── 1. PRODUTOS E VENDAS HISTÓRICAS REAIS DA PLANILHA ───────────────────────
const vendasHistoricas = [
  { nome: 'FIFA World Cup 2026 - Caixa de Figurinhas', custo: 18.56, qtd: 15, venda: 30.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Porta papel higiênico', custo: 7.99, qtd: 12, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Plaquinha da família', custo: 12.79, qtd: 3, venda: 35.00, categoria: 'Letreiros & Placas' },
  { nome: 'Mascote do Botafogo', custo: 33.14, qtd: 5, venda: 90.00, categoria: 'Futebol & Esportes' },
  { nome: 'Ore e Confie', custo: 19.00, qtd: 2, venda: 30.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Mascote do Flamengo', custo: 49.35, qtd: 3, venda: 90.00, categoria: 'Futebol & Esportes' },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista + Vela', custo: 28.94, qtd: 13, venda: 60.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista', custo: 37.62, qtd: 1, venda: 80.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Chaveiro Nossa Senhora', custo: 11.02, qtd: 18, venda: 12.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro Maquina retrato', custo: 7.69, qtd: 11, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Jesus Cristo', custo: 30.00, qtd: 1, venda: 65.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Suporte de Gatinho', custo: 9.75, qtd: 1, venda: 15.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Base do botafogo', custo: 14.64, qtd: 1, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Suporte de cachorro', custo: 15.42, qtd: 1, venda: 27.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Sagrada Familia', custo: 35.05, qtd: 2, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Cachorrinho com coração', custo: 9.61, qtd: 1, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Flamingo', custo: 8.53, qtd: 1, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Nada me faltará', custo: 16.13, qtd: 1, venda: 25.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Capivara Bailarina', custo: 30.31, qtd: 1, venda: 50.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Bonequinho do Botafogo', custo: 11.18, qtd: 4, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Bonequinho do Flamengo', custo: 11.36, qtd: 3, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Kit 2 Vasos', custo: 24.30, qtd: 1, venda: 28.00, categoria: 'Casa & Decoração' },
  { nome: 'Chaveiro Cruz do Vasco', custo: 4.75, qtd: 1, venda: 10.00, categoria: 'Futebol & Esportes' },
  { nome: 'Chaveiro do Botafogo', custo: 4.83, qtd: 5, venda: 10.00, categoria: 'Futebol & Esportes' },
  { nome: 'Estatua do Buda', custo: 40.11, qtd: 2, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Protetor de cabo', custo: 6.94, qtd: 8, venda: 15.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Trofeu do botafogo', custo: 10.42, qtd: 1, venda: 40.00, categoria: 'Futebol & Esportes' },
  { nome: 'Dinossauro articulado', custo: 17.59, qtd: 4, venda: 40.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Kit Lar doce Lar com Elefante', custo: 45.90, qtd: 2, venda: 65.00, categoria: 'Casa & Decoração' },
  { nome: 'Organizador de Maquiagem', custo: 68.53, qtd: 1, venda: 65.00, categoria: 'Organizadores' },
  { nome: 'Estatua Cristo Redentor', custo: 16.61, qtd: 1, venda: 35.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Estatua da Justiça', custo: 19.25, qtd: 1, venda: 40.00, categoria: 'Estátuas & Esculturas' },
  { nome: 'Chaveiro de Nome', custo: 2.17, qtd: 119, venda: 4.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Boneco Luigi (Irmãos Mario Bros) 33cm', custo: 81.68, qtd: 2, venda: 100.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Pantera cor de Rosa 23cm', custo: 29.36, qtd: 1, venda: 60.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Escultura do Leao', custo: 16.55, qtd: 2, venda: 20.00, categoria: 'Estátuas & Esculturas' },
  { nome: 'Escultura do Cavalo', custo: 26.00, qtd: 2, venda: 60.00, categoria: 'Estátuas & Esculturas' },
  { nome: 'Chaveiro do Flamengo', custo: 5.81, qtd: 3, venda: 10.00, categoria: 'Futebol & Esportes' },
  { nome: 'Chaveiro Robo Articulado', custo: 5.81, qtd: 150, venda: 7.50, categoria: 'Chaveiros & Brindes' },
  { nome: 'Boneco Mario Bros - 28cm', custo: 83.66, qtd: 1, venda: 130.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Sonic', custo: 67.00, qtd: 1, venda: 105.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Donk Kong 20cm', custo: 63.87, qtd: 1, venda: 120.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Super Mario Bros - Boneco Toddy 23cm', custo: 69.69, qtd: 1, venda: 100.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Chaveiro Branco Rosa Studio Grabriela Souza', custo: 3.99, qtd: 70, venda: 5.50, categoria: 'Corporativo & Brindes' },
  { nome: 'Chaveiro Nome Dia do Prof. Novo Mundo', custo: 3.28, qtd: 54, venda: 5.50, categoria: 'Corporativo & Brindes' },
  { nome: 'Escultura Nossa Senhora Aparecida + Vela personalizada', custo: 45.00, qtd: 1, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
];

// Produtos adicionais detalhados da precificação técnica da planilha
const catalogoAdicional = [
  { nome: 'Donk Kong 28cm', custo: 134.05, venda: 268.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco do Batman 19 cm', custo: 33.94, venda: 100.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco do PernaLonga 24cm', custo: 30.87, venda: 62.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Mascote do Vasco 20cm', custo: 77.53, venda: 155.00, categoria: 'Futebol & Esportes' },
  { nome: 'Luminaria Urso Polar', custo: 31.16, venda: 62.00, categoria: 'Luminárias & Decoração' },
  { nome: 'Luminaria Lareira natalina', custo: 83.04, venda: 166.00, categoria: 'Luminárias & Decoração' },
  { nome: 'Presepio Cesta 17cm x 11 cm', custo: 28.87, venda: 58.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Kit Nossa Senhora das Graças 16cm', custo: 34.76, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Estatua São Judas Tadeu 16cm', custo: 16.84, venda: 34.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Estatua São Benedito 15cm', custo: 18.19, venda: 36.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Imagem de João e Maria + Menino Jesus 15cm', custo: 91.97, venda: 184.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Suporte Duplo Para Controles Ps5 Ps4 Gamer', custo: 22.00, venda: 50.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Suporte Horizontal Compatível Com Ps5 Slim', custo: 18.00, venda: 45.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Suporte Headset Spider-man Black Edition', custo: 28.00, venda: 65.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Suporte Carregador Carro Elétrico Plug Tipo 2', custo: 32.00, venda: 75.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Organizador de Mesa Porta caneta', custo: 16.20, venda: 32.00, categoria: 'Organizadores' },
];

async function seed() {
  console.log('🚀 Iniciando importação dos dados reais da planilha CLA MAKER LAB...');

  // 1. Pega usuário admin para vincular às vendas
  const { data: users, error: userError } = await supabase.auth.admin.listUsers();
  if (userError || !users?.users?.length) {
    console.error('Nenhum usuário encontrado em auth.users');
    return;
  }
  const adminId = users.users[0].id;
  console.log('👤 Usuário Admin:', users.users[0].email, `(${adminId})`);

  // 2. Garante o cliente padrão Balcão
  const clienteBalcaoId = '00000000-0000-0000-0000-000000000001';
  await supabase.from('clientes').upsert({
    id: clienteBalcaoId,
    tipo: 'PF',
    nome: 'Consumidor Final (Balcão)',
    status: 'ATIVO',
    observacoes: 'Cliente padrão para vendas físicas e balcão',
  });
  console.log('✅ Cliente Balcão garantido');

  // 3. Cadastra ou atualiza todos os produtos no catálogo
  const todosProdutos = [...vendasHistoricas, ...catalogoAdicional];
  const mapaProdutos = {};

  let prodCount = 1;
  for (const p of todosProdutos) {
    const cod = `PRD-${String(prodCount).padStart(5, '0')}`;
    
    // Verifica se já existe produto com esse nome
    const { data: existente } = await supabase
      .from('produtos')
      .select('id, nome, preco_venda, preco_custo')
      .eq('nome', p.nome.trim())
      .maybeSingle();

    if (existente) {
      mapaProdutos[existente.nome] = existente;
      prodCount++;
      continue;
    }

    const { data: prodData, error: prodErr } = await supabase
      .from('produtos')
      .insert({
        codigo: cod,
        nome: p.nome.trim(),
        categoria: p.categoria || 'Geral',
        unidade: 'UN',
        preco_custo: p.custo.toFixed(4),
        preco_venda: p.venda.toFixed(4),
        ativo: true,
      })
      .select('id, nome, preco_venda, preco_custo')
      .single();

    if (prodErr) {
      console.error(`Erro ao inserir produto ${p.nome}:`, prodErr.message);
    } else if (prodData) {
      mapaProdutos[prodData.nome] = prodData;
      prodCount++;
    }
  }
  console.log(`✅ ${Object.keys(mapaProdutos).length} Produtos reais cadastrados no catálogo!`);

  // 4. Cadastra as 46 Vendas Reais com seus respectivos itens
  console.log('📦 Inserindo as vendas históricas...');
  let totalFat = 0;
  let totalLucro = 0;
  let vendaNum = 1;

  for (const v of vendasHistoricas) {
    const subtotal = v.qtd * v.venda;
    const custoTotal = v.qtd * v.custo;
    const lucro = subtotal - custoTotal;
    totalFat += subtotal;
    totalLucro += lucro;

    // Distribui datas para formar um gráfico realista de evolução
    const diasAtras = Math.floor(Math.random() * 25);
    const dataVenda = new Date();
    dataVenda.setDate(dataVenda.getDate() - diasAtras);
    const dataISO = dataVenda.toISOString();

    const numeroPed = `PED-${new Date().getFullYear()}-${String(vendaNum).padStart(5, '0')}`;

    const { data: pedData, error: pedErr } = await supabase
      .from('pedidos')
      .insert({
        numero: numeroPed,
        cliente_id: clienteBalcaoId,
        status: 'CONFIRMADO',
        forma_pagamento: v.qtd > 10 ? 'PIX' : (vendaNum % 2 === 0 ? 'CARTAO_CREDITO' : 'PIX'),
        status_pagamento: 'PAGO',
        data_venda: dataISO.split('T')[0],
        subtotal: subtotal.toFixed(4),
        desconto: '0.0000',
        total: subtotal.toFixed(4),
        total_custo: custoTotal.toFixed(4),
        observacoes: `Venda importada da planilha histórica (${v.nome})`,
        user_id: adminId,
        created_at: dataISO,
      })
      .select('id')
      .single();

    if (pedData) {
      await supabase.from('pedido_itens').insert({
        pedido_id: pedData.id,
        descricao: v.nome,
        quantidade: v.qtd.toString(),
        unidade: 'UN',
        preco_unitario: v.venda.toFixed(4),
        desconto_item: '0.0000',
        custo_estimado: v.custo.toFixed(4),
        ordem: 1,
      });
      vendaNum++;
    }
  }

  console.log('🎉 SUCESSO ABSOLUTO!');
  console.log(`📊 Total de Vendas Importadas: ${vendaNum - 1}`);
  console.log(`💰 Faturamento Total Importado: R$ ${totalFat.toFixed(2)}`);
  console.log(`📈 Lucro Bruto Total Importado: R$ ${totalLucro.toFixed(2)}`);
}

seed().catch(console.error);
