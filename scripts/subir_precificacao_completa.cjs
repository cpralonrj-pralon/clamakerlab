const fs = require('fs');
const path = require('path');
const { getSupabaseAdminClient } = require('./supabase-client.cjs');

const supabase = getSupabaseAdminClient();

// 126 Produtos para Precificação da Planilha Oficial CLA MAKER LAB
const produtosRaw = [
  { nome: 'FIFA World Cup 2026 - Caixa de Figurinhas', custoKg: 99.99, peso: 125, horas: 4.30 },
  { nome: 'Placa Familia', custoKg: 99.99, peso: 244, horas: 18.1 },
  { nome: 'Suporte Papel Higienico', custoKg: 99.99, peso: 82.57, horas: 2.37 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista', custoKg: 99.99, peso: 45.33, horas: 1.29 },
  { nome: 'Mascote do Botafogo', custoKg: 99.99, peso: 278.13, horas: 7.09 },
  { nome: 'Mascote do Flamengo', custoKg: 99.99, peso: 228, horas: 10.33 },
  { nome: 'Kit Ore e Confie + Leao', custoKg: 99.99, peso: 345, horas: 16.36 },
  { nome: 'Kit Ore e Confie + 2 Vasos', custoKg: 99.99, peso: 105.39, horas: 2 },
  { nome: 'Letra - Familia', custoKg: 99.99, peso: 174.69, horas: 5.2 },
  { nome: 'Letra - Home', custoKg: 99.99, peso: 513.74, horas: 19.56 },
  { nome: 'Letra - Home - 15cm', custoKg: 99.99, peso: 424, horas: 16 },
  { nome: 'Escultura Nossa Senhora Aparecida Arte Sacra Minimalista + Vela', custoKg: 99.99, peso: 142, horas: 7 },
  { nome: 'Kit Imagem + Ore e confie + Bandeja', custoKg: 99.99, peso: 186, horas: 12 },
  { nome: 'Kit 3 esculturas', custoKg: 99.99, peso: 236, horas: 15 },
  { nome: 'Letra Ele vive', custoKg: 99.99, peso: 197, horas: 17 },
  { nome: 'Escultura Enfeite Gestante Porta Ultrassom', custoKg: 99.99, peso: 85, horas: 7 },
  { nome: '5 Expositor De Brinco Em Formato De Orelha', custoKg: 99.99, peso: 94, horas: 4.29 },
  { nome: 'Chaveiro Nossa Senhora', custoKg: 99.99, peso: 41.03, horas: 3.42 },
  { nome: 'Chaveiro Maquina retrato', custoKg: 99.99, peso: 19.73, horas: 2 },
  { nome: 'Jesus Cristo', custoKg: 99.99, peso: 136.92, horas: 9.01 },
  { nome: 'Suporte de Gatinho', custoKg: 99.99, peso: 35.07, horas: 2.36 },
  { nome: 'Base do botafogo', custoKg: 99.99, peso: 76.78, horas: 2 },
  { nome: 'Suporte de cachorro', custoKg: 99.99, peso: 65.89, horas: 6.08 },
  { nome: 'Sagrada Familia', custoKg: 99.99, peso: 185, horas: 16 },
  { nome: 'Cachorrinho com coração', custoKg: 99.99, peso: 26.83, horas: 4.04 },
  { nome: 'Flamingo', custoKg: 99.99, peso: 22, horas: 3.09 },
  { nome: 'Nada me faltará', custoKg: 99.99, peso: 76.29, horas: 5 },
  { nome: 'Capivara Bailarina', custoKg: 99.99, peso: 163, horas: 12 },
  { nome: 'Bonequinho do Botafogo', custoKg: 99.99, peso: 43.06, horas: 3.25 },
  { nome: 'Bonequinho do Flamengo', custoKg: 99.99, peso: 44, horas: 3.38 },
  { nome: 'Kit 2 Vasos', custoKg: 99.99, peso: 117, horas: 11.21 },
  { nome: 'Chaveiro Cruz do Vasco', custoKg: 99.99, peso: 3.21, horas: 0.2 },
  { nome: 'Chaveiro do Botafogo', custoKg: 99.99, peso: 4, horas: 0.18 },
  { nome: 'Estatua do Buda', custoKg: 99.99, peso: 235, horas: 14 },
  { nome: 'Protetor de cabo', custoKg: 99.99, peso: 17, horas: 1.2 },
  { nome: 'Trofeu do botafogo', custoKg: 99.99, peso: 40, horas: 2.5 },
  { nome: 'Dinossauro articulado', custoKg: 99.99, peso: 84, horas: 6.01 },
  { nome: 'Trio de Vasos Cachepot Minimalista Pezinho Vasinho de Sala Decoração Delicada para Plantinhas', custoKg: 99.99, peso: 72.12, horas: 10 },
  { nome: 'Porta Pincéis de Maquiagem Almofada com Laço Organizador Decorativo Moderno Fosco', custoKg: 99.99, peso: 133, horas: 11 },
  { nome: 'Kit Lar doce Lar com Elefante', custoKg: 99.99, peso: 258, horas: 19 },
  { nome: 'Estatua da Justiça', custoKg: 99.99, peso: 89.18, horas: 8 },
  { nome: 'Estatua Cristo Redentor', custoKg: 99.99, peso: 76, horas: 6 },
  { nome: 'Organizador de Maquiagem', custoKg: 99.99, peso: 442.83, horas: 20 },
  { nome: 'Estatua Nossa Senhora de Fatima', custoKg: 99.99, peso: 38, horas: 3 },
  { nome: 'Chaveiro de Nome', custoKg: 99.99, peso: 5.15, horas: 0.25 },
  { nome: 'Ponteira do Lapis', custoKg: 99.99, peso: 6.58, horas: 0.3 },
  { nome: 'Organizador de Mesa Porta caneta', custoKg: 99.99, peso: 84.75, horas: 3.13 },
  { nome: 'Boneco Luigi (Irmãos Mario Bros) 33cm', custoKg: 99.99, peso: 466, horas: 40 },
  { nome: 'Placa Cruz de Malta com Base', custoKg: 99.99, peso: 156, horas: 11 },
  { nome: 'Boneco Pantera cor de Rosa 23cm', custoKg: 99.99, peso: 146, horas: 14.17 },
  { nome: 'Escultura do Leao', custoKg: 99.99, peso: 84, horas: 4 },
  { nome: 'Escultura do Cavalo', custoKg: 99.99, peso: 143, horas: 8.51 },
  { nome: 'Chaveiro do Flamengo', custoKg: 99.99, peso: 10.38, horas: 0.57 },
  { nome: 'Chaveiro Robo Articulado', custoKg: 99.99, peso: 6.34, horas: 1 },
  { nome: 'Estatua São Benedito 15cm', custoKg: 99.99, peso: 80.49, horas: 8 },
  { nome: 'Boneco Mario Bros - 28 cm', custoKg: 99.99, peso: 478, horas: 41 },
  { nome: 'Boneco Sonic - 24cm', custoKg: 99.99, peso: 363, horas: 36 },
  { nome: 'Boneco Pica Pau 27cm', custoKg: 99.99, peso: 240, horas: 24 },
  { nome: 'Chaveiro Redondo Studio Grabriela Souza', custoKg: 99.99, peso: 12.87, horas: 1 },
  { nome: 'Chaveiro Vazado Studio Grabriela Souza', custoKg: 99.99, peso: 6.08, horas: 0.42 },
  { nome: 'Chaveiro Branco Rosa Studio Grabriela Souza', custoKg: 99.99, peso: 11.72, horas: 1 },
  { nome: 'Donk Kong 20cm', custoKg: 99.99, peso: 341, horas: 35 },
  { nome: 'Donk Kong 28cm', custoKg: 99.99, peso: 773, horas: 69 },
  { nome: 'Super Mario Bros - Boneco Toddy 23cm', custoKg: 99.99, peso: 410, horas: 30 },
  { nome: 'Kit Nossa Senhora 16cm', custoKg: 99.99, peso: 336, horas: 25 },
  { nome: 'Topo de Bolo 60 anos', custoKg: 99.99, peso: 17.27, horas: 2 },
  { nome: 'Chaveiro Dia do Prof. Projeto Colegio Novo Mundo - 7cm', custoKg: 99.99, peso: 8, horas: 0.5 },
  { nome: 'Cruz de Malta Pequena Colar Parede', custoKg: 99.99, peso: 22, horas: 1.21 },
  { nome: 'Conjunto Ponteira de Lapis + 2 Clips', custoKg: 99.99, peso: 20, horas: 2.07 },
  { nome: 'Clip Dia dos Professores', custoKg: 99.99, peso: 8, horas: 1 },
  { nome: 'Boneco do Batman 19 cm', custoKg: 99.99, peso: 177, horas: 20 },
  { nome: 'Mascote do Vasco 20cm', custoKg: 99.99, peso: 415, horas: 44 },
  { nome: 'Luminaria Urso Polar', custoKg: 99.99, peso: 170, horas: 12 },
  { nome: 'Arvore de Natal 15cm', custoKg: 99.99, peso: 58, horas: 4.5 },
  { nome: 'Personagens do Presepio 10 cm', custoKg: 99.99, peso: 30, horas: 2.5 },
  { nome: 'Bandeija', custoKg: 99.99, peso: 65, horas: 2.5 },
  { nome: 'Pote de doces Grinch 15cm', custoKg: 99.99, peso: 217, horas: 16 },
  { nome: 'Pode de doce Boneco de Neve - A 7cm L 15cm', custoKg: 99.99, peso: 314, horas: 21 },
  { nome: 'Bola Natal Nome Personalizado', custoKg: 99.99, peso: 15, horas: 1.3 },
  { nome: 'Enfeite Personalizado de Arvore de Natal', custoKg: 99.99, peso: 15, horas: 1.4 },
  { nome: 'Enfeite Presente 2 Peças', custoKg: 99.99, peso: 96, horas: 3 },
  { nome: 'Soldadinhos de Chumbo', custoKg: 99.99, peso: 107, horas: 12 },
  { nome: 'Amigurumis Papai Noel', custoKg: 99.99, peso: 27, horas: 4.2 },
  { nome: 'Amigurumis Biscoito', custoKg: 99.99, peso: 20, horas: 2.3 },
  { nome: 'Amigurumis Rena', custoKg: 99.99, peso: 18, horas: 3.14 },
  { nome: 'Bola de Natal Papai Noel', custoKg: 99.99, peso: 112, horas: 11.27 },
  { nome: 'Arvore de Natal com Vela 15cm', custoKg: 99.99, peso: 128, horas: 6.31 },
  { nome: 'Varinha do Mickey para Cartão - Modelo 1', custoKg: 99.99, peso: 197, horas: 9 },
  { nome: 'Varinha do Mickey para Cartão - Modelo 2', custoKg: 99.99, peso: 109, horas: 8 },
  { nome: 'Varinha do Miney para Cartão - Modelo 2', custoKg: 99.99, peso: 138, horas: 9 },
  { nome: 'Varinha do Mickey ice cream para Cartão - Modelo 1', custoKg: 99.99, peso: 115, horas: 9 },
  { nome: 'Varinha do Miney ice cream para Cartão - Modelo 1', custoKg: 99.99, peso: 132, horas: 11 },
  { nome: 'Varinha para Cartão/ Ingresso - Modelo 1', custoKg: 99.99, peso: 131, horas: 9 },
  { nome: 'Varinha para Cartão/ Ingresso - Modelo 2', custoKg: 99.99, peso: 76, horas: 6 },
  { nome: 'Varinha para Cartão/ Ingresso - Modelo 3', custoKg: 99.99, peso: 122, horas: 9 },
  { nome: 'Varinha para Cartão/ Ingresso Estrela Irmaos Mario - Modelo 4', custoKg: 99.99, peso: 121, horas: 10 },
  { nome: 'Varinha para Cartão/ Ingresso Estrela - Modelo 5', custoKg: 99.99, peso: 145, horas: 11 },
  { nome: 'Boneco do PernaLonga 24cm', custoKg: 99.99, peso: 156, horas: 20 },
  { nome: 'Placa Feliz Natal 11cm x 16cm', custoKg: 99.99, peso: 85, horas: 6 },
  { nome: 'Arvore de Natal Articulada', custoKg: 99.99, peso: 27, horas: 5.32 },
  { nome: 'Ejetor Hello Kitty', custoKg: 99.99, peso: 19, horas: 1.15 },
  { nome: 'Ejetor Morango', custoKg: 99.99, peso: 28, horas: 2.5 },
  { nome: 'Ejetor Fundo do Mar com 5 Unidades', custoKg: 99.99, peso: 68, horas: 4.5 },
  { nome: 'Ejetor Molduras 6 Unidades', custoKg: 99.99, peso: 51, horas: 4.3 },
  { nome: '4 Bolas de Natal Vermelhas', custoKg: 99.99, peso: 222, horas: 14 },
  { nome: 'Bola de Natal Personalizavel', custoKg: 99.99, peso: 32, horas: 2 },
  { nome: 'Guinomo em Pe', custoKg: 99.99, peso: 56, horas: 5 },
  { nome: 'Guinomo Articulado', custoKg: 99.99, peso: 80, horas: 7 },
  { nome: 'Presepio Cesta 17cm x 11 cm', custoKg: 99.99, peso: 147, horas: 13 },
  { nome: 'Porta Caneta Sarcedote', custoKg: 99.99, peso: 167, horas: 13 },
  { nome: 'Porta Caneta Coroinha', custoKg: 99.99, peso: 110, horas: 4.5 },
  { nome: 'Porta Canetas clérico', custoKg: 99.99, peso: 105, horas: 4.5 },
  { nome: 'Porta canetas acólito', custoKg: 99.99, peso: 117, horas: 4.5 },
  { nome: 'Porta Vela de LED Boneco de Neve', custoKg: 99.99, peso: 67, horas: 3.5 },
  { nome: 'Enfeite de Arvore Suporte para Doce', custoKg: 99.99, peso: 15, horas: 0.45 },
  { nome: 'Boneco Gengibre Suporte para Doce', custoKg: 99.99, peso: 46, horas: 2 },
  { nome: 'Kit Anjo com vela 15cm 12cm 10cm', custoKg: 99.99, peso: 115, horas: 13 },
  { nome: 'Caixa Biscoito de Gengibre', custoKg: 99.99, peso: 44, horas: 1.3 },
  { nome: 'Chaveiro Santa Teresinha', custoKg: 99.99, peso: 22, horas: 3 },
  { nome: 'Kit Santa Teresinha com bandeja e porta vela', custoKg: 99.99, peso: 142, horas: 8 },
  { nome: 'Sagrada Familia V2 17cm', custoKg: 99.99, peso: 180, horas: 8 },
  { nome: 'Busto Jesus cristo 17cm', custoKg: 99.99, peso: 166, horas: 7 },
  { nome: 'Chaveiro de Cartola', custoKg: 99.99, peso: 11, horas: 0.5 },
  { nome: 'Kit Nossa Senhora das Graças 16cm', custoKg: 99.99, peso: 208, horas: 10 },
  { nome: 'Estatua São Judas Tadeu 16cm', custoKg: 99.99, peso: 96, horas: 6 },
  { nome: 'Arvore de Natal em Espiral 15cm', custoKg: 99.99, peso: 39, horas: 2 },
  { nome: 'Luminaria Lareira natalina', custoKg: 99.99, peso: 580, horas: 20 },
  { nome: 'Letreiro HO HO HO 15cm', custoKg: 99.99, peso: 52, horas: 2 },
  { nome: 'Tijela Noel 16cm', custoKg: 99.99, peso: 279, horas: 8 },
  { nome: 'Tijela Noel 21cm', custoKg: 99.99, peso: 463, horas: 13 },
  { nome: 'Conjunto de 6 Petisqueiras Natalinas', custoKg: 99.99, peso: 130, horas: 5 },
  { nome: 'Imagem de João e Maria + Menino Jesus 15cm', custoKg: 99.99, peso: 577, horas: 38 },
  { nome: 'Chaveiro rvgestão', custoKg: 99.99, peso: 13, horas: 0.56 },
  { nome: 'Borboleta Personalizada Com Nome', custoKg: 99.99, peso: 185, horas: 16 },
  { nome: 'Placa Personalizada - Profissão', custoKg: 99.99, peso: 80, horas: 3 },
  { nome: 'Mini Jesus Sentando', custoKg: 99.99, peso: 65, horas: 5 },
  { nome: 'Porta Lapis Botafogo', custoKg: 99.99, peso: 78, horas: 3 },
];

function categorizar(nome) {
  const n = nome.toLowerCase();
  if (n.includes('natal') || n.includes('noel') || n.includes('gengibre') || n.includes('boneco de neve') || n.includes('presepio') || n.includes('grinch') || n.includes('petisqueiras')) return 'Natal & Festas';
  if (n.includes('chaveiro') || n.includes('clips') || n.includes('ponteira')) return 'Chaveiros & Brindes';
  if (n.includes('botafogo') || n.includes('flamengo') || n.includes('vasco') || n.includes('futebol') || n.includes('fifa')) return 'Futebol & Esportes';
  if (n.includes('nossa senhora') || n.includes('jesus') || n.includes('santa') || n.includes('buda') || n.includes('santo') || n.includes('bênção') || n.includes('sagrada') || n.includes('ore e confie') || n.includes('cruz') || n.includes('são')) return 'Arte Sacra & Religiosa';
  if (n.includes('mario') || n.includes('sonic') || n.includes('luigi') || n.includes('donk kong') || n.includes('batman') || n.includes('pica pau') || n.includes('geek') || n.includes('capivara') || n.includes('dinossauro') || n.includes('mickey') || n.includes('miney') || n.includes('pantera')) return 'Geek / Colecionáveis';
  if (n.includes('suporte') || n.includes('porta') || n.includes('organizador')) return 'Suportes & Organizadores';
  if (n.includes('luminaria') || n.includes('vaso') || n.includes('placa') || n.includes('letra') || n.includes('escultura') || n.includes('leao') || n.includes('cavalo')) return 'Casa & Decoração';
  return 'Geral';
}

async function processar() {
  console.log(`🚀 Iniciando cálculo e cadastro de ${produtosRaw.length} produtos na Precificação 3D...`);

  // Parâmetros fixos da Bambu Lab A1
  const consumoKwhHora = (350 / 1000) * 1.21; // 0.4235 R$/h
  const amortizacaoHora = 5400 / 20000;       // 0.27 R$/h
  const embalagemFixa = 2.33;                 // R$ 2,33
  const perdaPercent = 0.2186;                // 21.86%
  const markupBalcao = 2.0;                   // 2.0x
  const markupMarketplace = 1.2;              // 1.2x

  // 1. Obtém catálogo atual no Supabase
  const { data: prodsDb } = await supabase.from('produtos').select('id, codigo, nome');
  let maxCodigo = 88;
  const mapaExistentes = {};

  prodsDb?.forEach((p) => {
    mapaExistentes[p.nome.trim().toLowerCase()] = p;
    const m = p.codigo?.match(/\d+/);
    if (m) {
      const num = parseInt(m[0], 10);
      if (num > maxCodigo) maxCodigo = num;
    }
  });

  const produtosCalculados = [];
  let inseridos = 0;
  let atualizados = 0;

  for (const item of produtosRaw) {
    const nome = item.nome.trim();
    const chave = nome.toLowerCase();
    const cat = categorizar(nome);

    // Cálculos Exatos da Planilha PRECI2025
    const valorGastoFilamento = (item.peso / 1000) * item.custoKg;
    const custoEnergia = item.horas * consumoKwhHora;
    const amortizacao = item.horas * amortizacaoHora;
    const custoBase = valorGastoFilamento + custoEnergia + amortizacao + embalagemFixa;
    const custoTotalPerda = custoBase * (1 + perdaPercent);

    // Preços de Venda
    const precoFisico = custoTotalPerda * markupBalcao;
    const lucroFisico = precoFisico - custoTotalPerda;

    // Shopee: ((Custo * 1.2) / 0.8) + 4
    const precoShopee = ((custoTotalPerda * markupMarketplace) / 0.8) + 4.00;
    const lucroShopee = (precoShopee * 0.8 - 4.00) - custoTotalPerda;

    // Mercado Livre: ((Custo * 1.2) / 0.86) + 4
    const precoML = ((custoTotalPerda * markupMarketplace) / 0.86) + 4.00;
    const lucroML = (precoML * 0.86 - 4.00) - custoTotalPerda;

    const dadosCalculados = {
      nome,
      categoria: cat,
      custoKg: item.custoKg,
      pesoGr: item.peso,
      horas: item.horas,
      valorGastoFilamento: Number(valorGastoFilamento.toFixed(2)),
      consumoKwhHora: Number(consumoKwhHora.toFixed(4)),
      custoEnergia: Number(custoEnergia.toFixed(2)),
      amortizacao: Number(amortizacao.toFixed(2)),
      embalagem: embalagemFixa,
      custoProduto: Number(custoBase.toFixed(2)),
      custoTotalPerda: Number(custoTotalPerda.toFixed(2)),
      precoFisico: Number(precoFisico.toFixed(2)),
      precoShopee: Number(precoShopee.toFixed(2)),
      precoML: Number(precoML.toFixed(2)),
      lucroFisico: Number(lucroFisico.toFixed(2)),
      lucroShopee: Number(lucroShopee.toFixed(2)),
      lucroML: Number(lucroML.toFixed(2)),
      salvoNoBanco: true,
    };
    produtosCalculados.push(dadosCalculados);

    const desc = `Peso: ${item.peso}g | Horas: ${item.horas}h | Shopee: R$ ${precoShopee.toFixed(2)} | ML: R$ ${precoML.toFixed(2)} | Custo com Perda 21.86%`;

    if (mapaExistentes[chave]) {
      // Atualiza produto existente com os custos técnicos apurados da planilha
      await supabase
        .from('produtos')
        .update({
          preco_custo: custoTotalPerda.toFixed(4),
          preco_venda: precoFisico.toFixed(4),
          descricao: desc,
          categoria: cat,
          ativo: true,
        })
        .eq('id', mapaExistentes[chave].id);
      atualizados++;
    } else {
      // Insere novo produto com código sequencial único
      maxCodigo++;
      const novoCodigo = `PRD-${String(maxCodigo).padStart(5, '0')}`;
      const { data: inserted, error: errInsert } = await supabase
        .from('produtos')
        .insert({
          codigo: novoCodigo,
          nome,
          categoria: cat,
          unidade: 'UN',
          preco_custo: custoTotalPerda.toFixed(4),
          preco_venda: precoFisico.toFixed(4),
          descricao: desc,
          ativo: true,
        })
        .select()
        .single();

      if (inserted) {
        mapaExistentes[chave] = inserted;
        inseridos++;
      } else if (errInsert) {
        console.error(`Erro ao inserir ${nome}:`, errInsert.message);
      }
    }
  }

  // 2. Salva arquivo JSON com os 126 produtos para carregamento imediato na tela
  const targetJson = path.resolve(__dirname, '..', 'src', 'data', 'precificacao_produtos.json');
  fs.mkdirSync(path.dirname(targetJson), { recursive: true });
  fs.writeFileSync(targetJson, JSON.stringify(produtosCalculados, null, 2), 'utf8');

  console.log('───────────────────────────────────────────────────────');
  console.log(`🎉 SUCESSO! Total de Peças Processadas: ${produtosCalculados.length}`);
  console.log(`📦 Produtos Novos Cadastrados: ${inseridos}`);
  console.log(`🔄 Produtos Existentes Atualizados: ${atualizados}`);
  console.log(`💾 Base Salva em: src/data/precificacao_produtos.json`);
  console.log('───────────────────────────────────────────────────────');
}

processar().catch(console.error);
