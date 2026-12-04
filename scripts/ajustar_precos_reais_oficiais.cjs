const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// Tabela oficial exata enviada pelo usuário
const tabelaOficial = [
  { nome: 'FIFA World Cup 2026 - Caixa de Figurinhas', custo: 18.56, qtd: 15, venda: 30.00, total: 450.00 },
  { nome: 'Porta papel higiênico', custo: 7.99, qtd: 20, venda: 15.00, total: 300.00 },
  { nome: 'Plaquinha da família', custo: 12.79, qtd: 4, venda: 35.00, total: 140.00 },
  { nome: 'Mascote do Botafogo', custo: 33.14, qtd: 5, venda: 90.00, total: 450.00 },
  { nome: 'Ore e Confie', custo: 19.00, qtd: 3, venda: 30.00, total: 90.00 },
  { nome: 'Mascote do Flamengo', custo: 49.35, qtd: 4, venda: 90.00, total: 360.00 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista + Vela', custo: 28.94, qtd: 24, venda: 60.00, total: 1440.00 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista', custo: 37.62, qtd: 1, venda: 80.00, total: 80.00 },
  { nome: 'Chaveiro Nossa Senhora', custo: 11.02, qtd: 22, venda: 12.00, total: 264.00 },
  { nome: 'Chaveiro Maquina retrato', custo: 7.69, qtd: 11, venda: 10.00, total: 110.00 },
  { nome: 'Jesus Cristo', custo: 30.00, qtd: 1, venda: 65.00, total: 65.00 },
  { nome: 'Suporte de Gatinho', custo: 9.75, qtd: 1, venda: 15.00, total: 15.00 },
  { nome: 'Base do botafogo', custo: 14.64, qtd: 1, venda: 20.00, total: 20.00 },
  { nome: 'Suporte de cachorro', custo: 15.42, qtd: 1, venda: 27.00, total: 27.00 },
  { nome: 'Sagrada Familia', custo: 35.05, qtd: 5, venda: 70.00, total: 350.00 },
  { nome: 'Cachorrinho com coração', custo: 9.61, qtd: 1, venda: 15.00, total: 15.00 },
  { nome: 'Flamingo', custo: 8.53, qtd: 1, venda: 15.00, total: 15.00 },
  { nome: 'Nada me faltará', custo: 16.13, qtd: 1, venda: 25.00, total: 25.00 },
  { nome: 'Capivara Bailarina', custo: 30.31, qtd: 1, venda: 50.00, total: 50.00 },
  { nome: 'Bonequinho do Botafogo', custo: 11.18, qtd: 6, venda: 20.00, total: 120.00 },
  { nome: 'Bonequinho do Flamengo', custo: 11.36, qtd: 3, venda: 20.00, total: 60.00 },
  { nome: 'Kit 2 Vasos', custo: 24.30, qtd: 1, venda: 28.00, total: 28.00 },
  { nome: 'Chaveiro Cruz do Vasco', custo: 4.75, qtd: 2, venda: 10.00, total: 20.00 },
  { nome: 'Chaveiro do Botafogo', custo: 4.83, qtd: 5, venda: 10.00, total: 50.00 },
  { nome: 'Estatua do Buda', custo: 40.11, qtd: 2, venda: 70.00, total: 140.00 },
  { nome: 'Protetor de cabo', custo: 6.94, qtd: 13, venda: 15.00, total: 195.00 },
  { nome: 'Trofeu do botafogo', custo: 10.42, qtd: 1, venda: 40.00, total: 40.00 },
  { nome: 'Dinossauro articulado', custo: 17.59, qtd: 4, venda: 40.00, total: 160.00 },
  { nome: 'Kit Lar doce Lar com Elefante', custo: 45.90, qtd: 2, venda: 65.00, total: 130.00 },
  { nome: 'Organizador de Maquiagem', custo: 68.53, qtd: 1, venda: 65.00, total: 65.00 },
  { nome: 'Estatua Cristo Redentor', custo: 16.61, qtd: 1, venda: 35.00, total: 35.00 },
  { nome: 'Estatua da Justiça', custo: 19.25, qtd: 1, venda: 40.00, total: 40.00 },
  { nome: 'Chaveiro de Nome - Atacado', custo: 2.17, qtd: 150, venda: 4.00, total: 600.00 },
  { nome: 'Boneco Luigi (Irmãos Mario Bros) 33cm', custo: 81.68, qtd: 2, venda: 100.00, total: 200.00 },
  { nome: 'Boneco Pantera cor de Rosa 23cm', custo: 29.36, qtd: 1, venda: 60.00, total: 60.00 },
  { nome: 'Escultura do Leao', custo: 16.55, qtd: 2, venda: 20.00, total: 40.00 },
  { nome: 'Escultura do Cavalo', custo: 26.00, qtd: 2, venda: 60.00, total: 120.00 },
  { nome: 'Chaveiro do Flamengo', custo: 5.81, qtd: 3, venda: 10.00, total: 30.00 },
  { nome: 'Chaveiro Robo Articulado', custo: 5.81, qtd: 150, venda: 7.50, total: 1125.00 },
  { nome: 'Boneco Mario Bros - 28cm', custo: 83.66, qtd: 1, venda: 130.00, total: 130.00 },
  { nome: 'Boneco Sonic', custo: 67.00, qtd: 1, venda: 105.00, total: 105.00 },
  { nome: 'Boneco Donk Kong 20cm', custo: 63.87, qtd: 2, venda: 120.00, total: 240.00 },
  { nome: 'Super Mario Bros - Boneco Toddy 23cm', custo: 69.69, qtd: 1, venda: 100.00, total: 100.00 },
  { nome: 'Chaveiro Branco Rosa Studio Grabriela Souza', custo: 3.99, qtd: 74, venda: 5.50, total: 407.00 },
  { nome: 'Chaveiro Nome Dia do Prof. Novo Mundo', custo: 3.28, qtd: 54, venda: 5.50, total: 297.00 },
  { nome: 'Escultura Nossa Senhora Aparecida + Vela personalizada', custo: 45.00, qtd: 1, venda: 70.00, total: 70.00 },
  { nome: 'Ponteira de lapis', custo: 5.21, qtd: 1, venda: 10.00, total: 10.00 },
  { nome: 'Chaveiro de Nome - Varejo', custo: 2.17, qtd: 44, venda: 5.00, total: 220.00 },
  { nome: 'Placa Cruz de Malta com Base', custo: 28.94, qtd: 1, venda: 32.00, total: 32.00 },
  { nome: 'Borboleta Personalizada com Nome', custo: 32.85, qtd: 9, venda: 35.00, total: 315.00 },
  { nome: 'Estatua de São Bento', custo: 18.19, qtd: 1, venda: 30.00, total: 30.00 },
  { nome: 'Decoração topo de Bolo', custo: 7.39, qtd: 1, venda: 15.00, total: 15.00 },
  { nome: 'Cruz de Malta Pequena Colar Parede', custo: 5.35, qtd: 1, venda: 10.00, total: 10.00 },
  { nome: 'Chaveiro Personalizado 2 cores', custo: 3.28, qtd: 87, venda: 5.50, total: 478.50 },
  { nome: 'Porta cartão Direito', custo: 20.00, qtd: 1, venda: 30.00, total: 30.00 },
  { nome: 'Enfeite Personalizado de Arvore de Natal', custo: 6.80, qtd: 19, venda: 11.00, total: 209.00 },
  { nome: 'Luminaria Urso Polar', custo: 31.16, qtd: 3, venda: 58.00, total: 174.00 },
  { nome: 'Amigurimis', custo: 8.57, qtd: 6, venda: 18.00, total: 108.00 },
  { nome: 'Enfeite Presente 2 Peças', custo: 17.50, qtd: 2, venda: 35.00, total: 70.00 },
  { nome: 'Soldadinhos de Chumbo', custo: 23.48, qtd: 5, venda: 45.00, total: 225.00 },
  { nome: 'Conjunto Arvore Presepio Bandeja', custo: 35.00, qtd: 5, venda: 75.00, total: 375.00 },
  { nome: 'Kit Natalino', custo: 45.00, qtd: 5, venda: 94.00, total: 470.00 },
  { nome: 'Placa Feliz Natal 11cm x 16cm', custo: 14.99, qtd: 1, venda: 25.00, total: 25.00 },
  { nome: 'Presepio Cesta 17cm x 11 cm', custo: 28.87, qtd: 6, venda: 60.00, total: 360.00 },
  { nome: 'Caixa Biscoito de Gengibre', custo: 10.29, qtd: 5, venda: 20.00, total: 100.00 },
  { nome: 'Porta Pinceis', custo: 18.00, qtd: 1, venda: 40.00, total: 40.00 },
  { nome: 'Porte de Doces Grinchin', custo: 38.95, qtd: 1, venda: 57.00, total: 57.00 },
  { nome: 'Chaveiro Cartola Magico', custo: 3.65, qtd: 110, venda: 4.20, total: 462.00 },
  { nome: 'Pode de doce Boneco de Neve - A 7cm L 15cm', custo: 53.35, qtd: 1, venda: 70.00, total: 70.00 },
  { nome: 'Kit Nossa Senhora das Graças 16cm', custo: 34.76, qtd: 2, venda: 75.00, total: 150.00 },
  { nome: 'Arvore Aramada', custo: 5.50, qtd: 2, venda: 12.00, total: 24.00 },
  { nome: 'Guinomo articulado', custo: 17.61, qtd: 3, venda: 28.00, total: 84.00 },
  { nome: 'Guinomo em Pé', custo: 13.66, qtd: 2, venda: 23.00, total: 46.00 },
  { nome: 'Chaveiro Personalizado - RV GESTÃO', custo: 3.92, qtd: 100, venda: 6.50, total: 650.00 },
];

async function ajustarPrecosReais() {
  console.log('🔄 Ajustando Preço de Custo e Preço de Venda do Catálogo com a Planilha Oficial...');

  const { data: produtosDb } = await supabase.from('produtos').select('id, nome, codigo');
  const mapaDb = {};
  produtosDb?.forEach(p => {
    mapaDb[p.nome.trim().toLowerCase()] = p;
  });

  let ajustados = 0;
  for (const item of tabelaOficial) {
    const chave = item.nome.trim().toLowerCase();
    const prod = mapaDb[chave];
    if (prod) {
      await supabase
        .from('produtos')
        .update({
          preco_custo: item.custo.toFixed(4),
          preco_venda: item.venda.toFixed(4),
        })
        .eq('id', prod.id);
      ajustados++;
    }
  }

  console.log(`✅ ${ajustados} produtos ajustados para o preço de venda e custo oficial da sua tabela!`);

  // Também ajusta os pedidos e itens para garantir total fidelidade
  console.log('📦 Sincronizando preços nos itens de pedidos...');
  const { data: itensDb } = await supabase.from('pedido_itens').select('id, descricao, pedido_id, produto_id');
  const mapaItens = {};
  tabelaOficial.forEach(t => {
    mapaItens[t.nome.trim().toLowerCase()] = t;
  });

  let itensSinc = 0;
  for (const it of itensDb || []) {
    const info = mapaItens[it.descricao.trim().toLowerCase()];
    if (info) {
      await supabase
        .from('pedido_itens')
        .update({
          preco_unitario: info.venda.toFixed(4),
          custo_estimado: info.custo.toFixed(4),
          quantidade: info.qtd.toString(),
        })
        .eq('id', it.id);

      // Atualiza o total do pedido
      const totalPed = info.qtd * info.venda;
      const custoPed = info.qtd * info.custo;
      await supabase
        .from('pedidos')
        .update({
          subtotal: totalPed.toFixed(4),
          total: totalPed.toFixed(4),
          total_custo: custoPed.toFixed(4),
        })
        .eq('id', it.pedido_id);

      itensSinc++;
    }
  }

  console.log(`✅ ${itensSinc} itens de vendas e pedidos sincronizados com valores exatos!`);
}

ajustarPrecosReais().catch(console.error);
