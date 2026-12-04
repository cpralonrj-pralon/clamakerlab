const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// Definição dos 26 produtos que precisam ser garantidos no catálogo
const produtosParaCadastrar = [
  { nome: 'Chaveiro de Nome - Atacado', custo: 2.17, venda: 4.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Ponteira de lapis', custo: 5.21, venda: 10.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Chaveiro de Nome - Varejo', custo: 2.17, venda: 5.00, categoria: 'Chaveiros & Brindes' },
  { nome: 'Placa Cruz de Malta com Base', custo: 28.94, venda: 32.00, categoria: 'Letreiros & Placas' },
  { nome: 'Borboleta Personalizada com Nome', custo: 32.85, venda: 35.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Estatua de São Bento', custo: 18.19, venda: 30.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Decoração topo de Bolo', custo: 7.39, venda: 15.00, categoria: 'Festas & Decoração' },
  { nome: 'Cruz de Malta Pequena Colar Parede', custo: 5.35, venda: 10.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Chaveiro Personalizado 2 cores', custo: 3.28, venda: 5.50, categoria: 'Chaveiros & Brindes' },
  { nome: 'Porta cartão Direito', custo: 20.00, venda: 30.00, categoria: 'Organizadores' },
  { nome: 'Enfeite Personalizado de Arvore de Natal', custo: 6.80, venda: 11.00, categoria: 'Natal & Festas' },
  { nome: 'Amigurimis', custo: 8.57, venda: 18.00, categoria: 'Decoração & Colecionáveis' },
  { nome: 'Enfeite Presente 2 Peças', custo: 17.50, venda: 35.00, categoria: 'Natal & Festas' },
  { nome: 'Soldadinhos de Chumbo', custo: 23.48, venda: 45.00, categoria: 'Natal & Festas' },
  { nome: 'Conjunto Arvore Presepio Bandeja', custo: 35.00, venda: 75.00, categoria: 'Natal & Festas' },
  { nome: 'Kit Natalino', custo: 45.00, venda: 94.00, categoria: 'Natal & Festas' },
  { nome: 'Placa Feliz Natal 11cm x 16cm', custo: 14.99, venda: 25.00, categoria: 'Natal & Festas' },
  { nome: 'Presepio Cesta 17cm x 11 cm', custo: 28.87, venda: 60.00, categoria: 'Natal & Festas' },
  { nome: 'Caixa Biscoito de Gengibre', custo: 10.29, venda: 20.00, categoria: 'Natal & Festas' },
  { nome: 'Porta Pinceis', custo: 18.00, venda: 40.00, categoria: 'Organizadores' },
  { nome: 'Porte de Doces Grinchin', custo: 38.95, venda: 57.00, categoria: 'Natal & Festas' },
  { nome: 'Chaveiro Cartola Magico', custo: 3.65, venda: 4.20, categoria: 'Chaveiros & Brindes' },
  { nome: 'Pode de doce Boneco de Neve - A 7cm L 15cm', custo: 53.35, venda: 70.00, categoria: 'Natal & Festas' },
  { nome: 'Kit Nossa Senhora das Graças 16cm', custo: 34.76, venda: 75.00, categoria: 'Arte Sacra & Religiosa' },
  { nome: 'Arvore Aramada', custo: 5.50, venda: 12.00, categoria: 'Natal & Festas' },
  { nome: 'Guinomo articulado', custo: 17.61, venda: 28.00, categoria: 'Natal & Festas' },
  { nome: 'Guinomo em Pé', custo: 13.66, venda: 23.00, categoria: 'Natal & Festas' },
  { nome: 'Chaveiro Personalizado - RV GESTÃO', custo: 3.92, venda: 6.50, categoria: 'Corporativo & Brindes' },
];

async function resolverFaltantes() {
  console.log('🔄 Cadastrando produtos restantes com códigos únicos...');

  // 1. Obtém o maior código existente
  const { data: todosProds } = await supabase.from('produtos').select('codigo, nome, id');
  let maxNum = 63;
  todosProds?.forEach(p => {
    const m = p.codigo?.match(/\d+/);
    if (m) {
      const num = parseInt(m[0], 10);
      if (num > maxNum) maxNum = num;
    }
  });

  const mapa = {};
  todosProds?.forEach(p => {
    mapa[p.nome.trim().toLowerCase()] = p.id;
  });

  for (const item of produtosParaCadastrar) {
    const chave = item.nome.trim().toLowerCase();
    if (!mapa[chave]) {
      maxNum++;
      const codigo = `PRD-${String(maxNum).padStart(5, '0')}`;
      const { data: novo, error: err } = await supabase
        .from('produtos')
        .insert({
          codigo: codigo,
          nome: item.nome.trim(),
          categoria: item.categoria,
          unidade: 'UN',
          preco_custo: item.custo.toFixed(4),
          preco_venda: item.venda.toFixed(4),
          ativo: true,
        })
        .select('id, nome')
        .single();

      if (novo) {
        mapa[chave] = novo.id;
        console.log(`✅ Produto criado: ${item.nome} (${codigo})`);
      } else if (err) {
        console.error(`Erro ao criar ${item.nome}:`, err.message);
      }
    }
  }

  // 2. Agora vincula todos os 74 itens ao produto_id correspondente
  console.log('🔗 Vinculando produto_id em todos os itens de pedidos...');
  const { data: itens } = await supabase.from('pedido_itens').select('id, descricao, produto_id');
  let atualizados = 0;

  for (const it of itens || []) {
    const prodId = mapa[it.descricao.trim().toLowerCase()];
    if (prodId && it.produto_id !== prodId) {
      await supabase.from('pedido_itens').update({ produto_id: prodId }).eq('id', it.id);
      atualizados++;
    }
  }

  console.log(`🎯 Atualizados ${atualizados} itens com Foreign Key!`);

  // 3. Validação final
  const { data: itensFinais } = await supabase.from('pedido_itens').select('id, produto_id');
  const comFk = itensFinais?.filter(i => i.produto_id !== null).length || 0;
  console.log(`📊 Placar Final: ${comFk} de ${itensFinais?.length} itens relacionados com chave estrangeira!`);
}

resolverFaltantes().catch(console.error);
