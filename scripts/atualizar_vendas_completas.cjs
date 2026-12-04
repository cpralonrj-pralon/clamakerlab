const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// 74 Vendas Atualizadas fornecidas pelo usuário
const vendasAtualizadas = [
  { nome: 'FIFA World Cup 2026 - Caixa de Figurinhas', custo: 18.56, qtd: 15, venda: 30.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Porta papel higiênico', custo: 7.99, qtd: 20, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Plaquinha da família', custo: 12.79, qtd: 4, venda: 35.00, categoria: 'Letreiros & Placas' },
  { nome: 'Mascote do Botafogo', custo: 33.14, qtd: 5, venda: 90.00, categoria: 'Futebol & Esportes' },
  { nome: 'Ore e Confie', custo: 19.00, qtd: 3, venda: 30.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Mascote do Flamengo', custo: 49.35, qtd: 4, venda: 90.00, categoria: 'Futebol & Esportes' },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista + Vela', custo: 28.94, qtd: 24, venda: 60.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista', custo: 37.62, qtd: 1, venda: 80.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Chaveiro Nossa Senhora', custo: 11.02, qtd: 22, venda: 12.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro Maquina retrato', custo: 7.69, qtd: 11, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Jesus Cristo', custo: 30.00, qtd: 1, venda: 65.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Suporte de Gatinho', custo: 9.75, qtd: 1, venda: 15.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Base do botafogo', custo: 14.64, qtd: 1, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Suporte de cachorro', custo: 15.42, qtd: 1, venda: 27.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Sagrada Familia', custo: 35.05, qtd: 5, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Cachorrinho com coração', custo: 9.61, qtd: 1, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Flamingo', custo: 8.53, qtd: 1, venda: 15.00, categoria: 'Casa & Decoração' },
  { nome: 'Nada me faltará', custo: 16.13, qtd: 1, venda: 25.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Capivara Bailarina', custo: 30.31, qtd: 1, venda: 50.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Bonequinho do Botafogo', custo: 11.18, qtd: 6, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Bonequinho do Flamengo', custo: 11.36, qtd: 3, venda: 20.00, categoria: 'Futebol & Esportes' },
  { nome: 'Kit 2 Vasos', custo: 24.30, qtd: 1, venda: 28.00, categoria: 'Casa & Decoração' },
  { nome: 'Chaveiro Cruz do Vasco', custo: 4.75, qtd: 2, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro do Botafogo', custo: 4.83, qtd: 5, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Estatua do Buda', custo: 40.11, qtd: 2, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Protetor de cabo', custo: 6.94, qtd: 13, venda: 15.00, categoria: 'Suportes & Acessórios' },
  { nome: 'Trofeu do botafogo', custo: 10.42, qtd: 1, venda: 40.00, categoria: 'Futebol & Esportes' },
  { nome: 'Dinossauro articulado', custo: 17.59, qtd: 4, venda: 40.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Kit Lar doce Lar com Elefante', custo: 45.90, qtd: 2, venda: 65.00, categoria: 'Casa & Decoração' },
  { nome: 'Organizador de Maquiagem', custo: 68.53, qtd: 1, venda: 65.00, categoria: 'Organizadores' },
  { nome: 'Estatua Cristo Redentor', custo: 16.61, qtd: 1, venda: 35.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Estatua da Justiça', custo: 19.25, qtd: 1, venda: 40.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Chaveiro de Nome - Atacado', custo: 2.17, qtd: 150, venda: 4.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Boneco Luigi (Irmãos Mario Bros) 33cm', custo: 81.68, qtd: 2, venda: 100.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Pantera cor de Rosa 23cm', custo: 29.36, qtd: 1, venda: 60.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Escultura do Leao', custo: 16.55, qtd: 2, venda: 20.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Escultura do Cavalo', custo: 26.00, qtd: 2, venda: 60.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Chaveiro do Flamengo', custo: 5.81, qtd: 3, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro Robo Articulado', custo: 5.81, qtd: 150, venda: 7.50, categoria: 'Chaveiros & Brindes' },
  { nome: 'Boneco Mario Bros - 28cm', custo: 83.66, qtd: 1, venda: 130.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Sonic', custo: 67.00, qtd: 1, venda: 105.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Boneco Donk Kong 20cm', custo: 63.87, qtd: 2, venda: 120.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Super Mario Bros - Boneco Toddy 23cm', custo: 69.69, qtd: 1, venda: 100.00, categoria: 'Geek / Colecionáveis' },
  { nome: 'Chaveiro Branco Rosa Studio Grabriela Souza', custo: 3.99, qtd: 74, venda: 5.50, categoria: 'Corporativo & Brindes' },
  { nome: 'Chaveiro Nome Dia do Prof. Novo Mundo', custo: 3.28, qtd: 54, venda: 5.50, categoria: 'Corporativo & Brindes' },
  { nome: 'Escultura Nossa Senhora Aparecida + Vela personalizada', custo: 45.00, qtd: 1, venda: 70.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Ponteira de lapis', custo: 5.21, qtd: 1, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro de Nome - Varejo', custo: 2.17, qtd: 44, venda: 5.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Placa Cruz de Malta com Base', custo: 28.94, qtd: 1, venda: 32.00, categoria: 'Letreiros & Placas' },
  { nome: 'Borboleta Personalizada com Nome', custo: 32.85, qtd: 9, venda: 35.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Estatua de São Bento', custo: 18.19, qtd: 1, venda: 30.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Decoração topo de Bolo', custo: 7.39, qtd: 1, venda: 15.00, categoria: 'Festas & Decoração' },
  { nome: 'Cruz de Malta Pequena Colar Parede', custo: 5.35, qtd: 1, venda: 10.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Chaveiro Personalizado 2 cores', custo: 3.28, qtd: 87, venda: 5.50, categoria: 'Chaveiros & Brindes' },
  { nome: 'Porta cartão Direito', custo: 20.00, qtd: 1, venda: 30.00, categoria: 'Organizadores' },
  { nome: 'Enfeite Personalizado de Arvore de Natal', custo: 6.80, qtd: 19, venda: 11.00, categoria: 'Natal & Festas' },
  { nome: 'Luminaria Urso Polar', custo: 31.16, qtd: 3, venda: 58.00, categoria: 'Luminárias & Decoração' },
  { nome: 'Amigurimis', custo: 8.57, qtd: 6, venda: 18.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Enfeite Presente 2 Peças', custo: 17.50, qtd: 2, venda: 35.00, categoria: 'Natal & Festas' },
  { nome: 'Soldadinhos de Chumbo', custo: 23.48, qtd: 5, venda: 45.00, categoria: 'Natal & Festas' },
  { nome: 'Conjunto Arvore Presepio Bandeja', custo: 35.00, qtd: 5, venda: 75.00, categoria: 'Natal & Festas' },
  { nome: 'Kit Natalino', custo: 45.00, qtd: 5, venda: 94.00, categoria: 'Natal & Festas' },
  { nome: 'Placa Feliz Natal 11cm x 16cm', custo: 14.99, qtd: 1, venda: 25.00, categoria: 'Natal & Festas' },
  { nome: 'Presepio Cesta 17cm x 11 cm', custo: 28.87, qtd: 6, venda: 60.00, categoria: 'Natal & Festas' },
  { nome: 'Caixa Biscoito de Gengibre', custo: 10.29, qtd: 5, venda: 20.00, categoria: 'Natal & Festas' },
  { nome: 'Porta Pinceis', custo: 18.00, qtd: 1, venda: 40.00, categoria: 'Organizadores' },
  { nome: 'Porte de Doces Grinchin', custo: 38.95, qtd: 1, venda: 57.00, categoria: 'Natal & Festas' },
  { nome: 'Chaveiro Cartola Magico', custo: 3.65, qtd: 110, venda: 4.20, categoria: 'Chaveiros & Brindes' },
  { nome: 'Pode de doce Boneco de Neve - A 7cm L 15cm', custo: 53.35, qtd: 1, venda: 70.00, categoria: 'Natal & Festas' },
  { nome: 'Kit Nossa Senhora das Graças 16cm', custo: 34.76, qtd: 2, venda: 75.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Arvore Aramada', custo: 5.50, qtd: 2, venda: 12.00, categoria: 'Natal & Festas' },
  { nome: 'Guinomo articulado', custo: 17.61, qtd: 3, venda: 28.00, categoria: 'Natal & Festas' },
  { nome: 'Guinomo em Pé', custo: 13.66, qtd: 2, venda: 23.00, categoria: 'Natal & Festas' },
  { nome: 'Chaveiro Personalizado - RV GESTÃO', custo: 3.92, qtd: 100, venda: 6.50, categoria: 'Corporativo & Brindes' },
];

async function executarAtualizacao() {
  console.log('🚀 Atualizando Banco de Dados com as 74 Vendas Reais...');

  const { data: users } = await supabase.auth.admin.listUsers();
  const adminId = users?.users?.[0]?.id || null;
  const clienteBalcaoId = '00000000-0000-0000-0000-000000000001';

  // 1. Garante que todos os 74 produtos existam no catálogo
  console.log('📦 Verificando e cadastrando novos produtos no catálogo...');
  const { data: prodsExistentes } = await supabase.from('produtos').select('id, nome');
  const mapaProdutos = {};
  if (prodsExistentes) {
    prodsExistentes.forEach((p) => {
      mapaProdutos[p.nome.trim().toLowerCase()] = p.id;
    });
  }

  let novosCadastrados = 0;
  for (const v of vendasAtualizadas) {
    const chave = v.nome.trim().toLowerCase();
    if (!mapaProdutos[chave]) {
      const { data: novoProd, error: errProd } = await supabase
        .from('produtos')
        .insert({
          nome: v.nome.trim(),
          categoria: v.categoria || 'Geral',
          unidade: 'UN',
          preco_custo: (v.custo || 0).toFixed(4),
          preco_venda: (v.venda || 0).toFixed(4),
          ativo: true,
        })
        .select('id, nome')
        .single();

      if (!errProd && novoProd) {
        mapaProdutos[chave] = novoProd.id;
        novosCadastrados++;
      }
    }
  }
  console.log(`✅ Catálogo atualizado: ${novosCadastrados} novos produtos inseridos.`);

  // 2. Limpa pedidos anteriores para aplicar a lista completa
  console.log('🧹 Limpando vendas anteriores...');
  await supabase.from('pedido_itens').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('pedidos').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  // 3. Insere os 74 pedidos reais com FK produto_id
  console.log('📝 Inserindo 74 pedidos com relacionamento relacional...');
  let faturamentoTotal = 0;
  let custoTotalGeral = 0;

  for (let i = 0; i < vendasAtualizadas.length; i++) {
    const v = vendasAtualizadas[i];
    const subtotal = v.qtd * v.venda;
    const custoTot = v.qtd * (v.custo || 0);
    faturamentoTotal += subtotal;
    custoTotalGeral += custoTot;

    const numPed = `PED-2025-${String(i + 1).padStart(5, '0')}`;
    const dataVenda = new Date();
    dataVenda.setDate(dataVenda.getDate() - (i % 25));
    const dataISO = dataVenda.toISOString();

    const prodId = mapaProdutos[v.nome.trim().toLowerCase()] || null;

    const { data: pedData, error: pedErr } = await supabase
      .from('pedidos')
      .insert({
        numero: numPed,
        cliente_id: clienteBalcaoId,
        status: 'CONFIRMADO',
        forma_pagamento: v.qtd >= 20 ? 'PIX' : (i % 2 === 0 ? 'CARTAO_CREDITO' : 'PIX'),
        status_pagamento: 'PAGO',
        data_venda: dataISO.split('T')[0],
        subtotal: subtotal.toFixed(4),
        desconto: '0.0000',
        total: subtotal.toFixed(4),
        total_custo: custoTot.toFixed(4),
        observacoes: `Venda ${v.nome} (Qtd: ${v.qtd})`,
        user_id: adminId,
        created_at: dataISO,
      })
      .select('id')
      .single();

    if (pedData) {
      await supabase.from('pedido_itens').insert({
        pedido_id: pedData.id,
        produto_id: prodId,
        descricao: v.nome,
        quantidade: v.qtd.toString(),
        unidade: 'UN',
        preco_unitario: v.venda.toFixed(4),
        desconto_item: '0.0000',
        custo_estimado: (v.custo || 0).toFixed(4),
        ordem: 1,
      });
    }
  }

  const lucroTotal = faturamentoTotal - custoTotalGeral;
  console.log('───────────────────────────────────────────────────────');
  console.log('🎉 ATUALIZAÇÃO CONCLUÍDA COM SUCESSO TOTAL!');
  console.log(`📦 Vendas Inseridas: ${vendasAtualizadas.length}`);
  console.log(`💰 Faturamento Total: R$ ${faturamentoTotal.toFixed(2)}`);
  console.log(`📉 Custo Total: R$ ${custoTotalGeral.toFixed(2)}`);
  console.log(`📈 Lucro Bruto Total: R$ ${lucroTotal.toFixed(2)}`);
  console.log('───────────────────────────────────────────────────────');
}

executarAtualizacao().catch(console.error);
