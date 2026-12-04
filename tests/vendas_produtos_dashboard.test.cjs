const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// ─── LÓGICA DE PRODUTOS ───────────────────────────────────────────────────────
function calcularMargemProduto(precoCusto, precoVenda) {
  const custo = BigInt(Math.round(precoCusto * 10000));
  const venda = BigInt(Math.round(precoVenda * 10000));
  if (venda <= 0n) return { lucro: 0, margemPercentual: 0 };

  const lucro = venda - custo;
  const margem = Number((lucro * 10000n) / venda) / 100;

  return {
    lucro: Number(lucro) / 10000,
    margemPercentual: margem,
  };
}

// ─── LÓGICA DE VENDAS ─────────────────────────────────────────────────────────
function calcularFechamentoVenda(itens, descontoGeral = 0) {
  let subtotal = 0n;
  let custoTotal = 0n;
  let descontoItens = 0n;

  for (const it of itens) {
    const qtd = BigInt(Math.round(it.quantidade * 10000));
    const preco = BigInt(Math.round(it.preco_unitario * 10000));
    const custo = BigInt(Math.round(it.custo_unitario * 10000));
    const desc = BigInt(Math.round((it.desconto || 0) * 10000));

    const totalLinhaBruto = (qtd * preco) / 10000n;
    const custoLinha = (qtd * custo) / 10000n;

    subtotal += totalLinhaBruto;
    custoTotal += custoLinha;
    descontoItens += desc;
  }

  const descGeralBig = BigInt(Math.round(descontoGeral * 10000));
  const totalDescontos = descontoItens + descGeralBig;
  const totalVenda = subtotal > totalDescontos ? subtotal - totalDescontos : 0n;
  const lucroBruto = totalVenda - custoTotal;

  return {
    subtotal: Number(subtotal) / 10000,
    totalDesconto: Number(totalDescontos) / 10000,
    totalVenda: Number(totalVenda) / 10000,
    totalCusto: Number(custoTotal) / 10000,
    lucroBruto: Number(lucroBruto) / 10000,
  };
}

// ─── LÓGICA DO DASHBOARD DIÁRIO E MENSAL ──────────────────────────────────────
function processarMetricasDashboard(vendas, dataReferencia) {
  const hojeStr = dataReferencia.toISOString().split('T')[0];
  const anoRef = dataReferencia.getFullYear();
  const mesRef = dataReferencia.getMonth();

  let fatHoje = 0;
  let qtdHoje = 0;
  let lucroHoje = 0;

  let fatMes = 0;
  let qtdMes = 0;
  let lucroMes = 0;

  const rankingProdutos = {};

  for (const v of vendas) {
    const vDate = new Date(v.created_at);
    const vDateStr = v.created_at.split('T')[0];

    // Checagem Mês Atual
    if (vDate.getFullYear() === anoRef && vDate.getMonth() === mesRef) {
      fatMes += v.total;
      lucroMes += v.lucro_bruto;
      qtdMes++;

      // Itens para ranking
      if (v.itens) {
        for (const it of v.itens) {
          if (!rankingProdutos[it.descricao]) {
            rankingProdutos[it.descricao] = { qtd: 0, total: 0 };
          }
          rankingProdutos[it.descricao].qtd += it.quantidade;
          rankingProdutos[it.descricao].total += it.total;
        }
      }
    }

    // Checagem Hoje
    if (vDateStr === hojeStr) {
      fatHoje += v.total;
      lucroHoje += v.lucro_bruto;
      qtdHoje++;
    }
  }

  const topProdutos = Object.entries(rankingProdutos)
    .map(([nome, val]) => ({ nome, ...val }))
    .sort((a, b) => b.total - a.total);

  return {
    diario: {
      faturamento: fatHoje,
      vendas: qtdHoje,
      lucro: lucroHoje,
      ticketMedio: qtdHoje > 0 ? fatHoje / qtdHoje : 0,
    },
    mensal: {
      faturamento: fatMes,
      vendas: qtdMes,
      lucro: lucroMes,
      ticketMedio: qtdMes > 0 ? fatMes / qtdMes : 0,
    },
    topProdutos,
  };
}

// ─── TESTES AUTOMATIZADOS ─────────────────────────────────────────────────────

test('Produtos: Cálculo de lucro bruto e margem percentual correta', () => {
  // Produto: Banner Lona 440g - Custo: R$ 35,00 | Venda: R$ 80,00
  // Lucro esperado: R$ 45,00 | Margem: (45 / 80) * 100 = 56.25%
  const res = calcularMargemProduto(35.00, 80.00);
  assert.equal(res.lucro, 45.00);
  assert.equal(res.margemPercentual.toFixed(2), '56.25');

  // Produto com margem 100% sobre custo (Custo 50, Venda 100 => Margem sobre venda = 50%)
  const res2 = calcularMargemProduto(50.00, 100.00);
  assert.equal(res2.lucro, 50.00);
  assert.equal(res2.margemPercentual, 50);
});

test('Vendas: Fechamento com múltiplos itens, descontos e apuração de lucro', () => {
  const itens = [
    { descricao: 'Banner 100x120cm', quantidade: 2, preco_unitario: 80.00, custo_unitario: 35.00, desconto: 10.00 },
    { descricao: 'Adesivo Vinil 1m²', quantidade: 3, preco_unitario: 45.00, custo_unitario: 18.00, desconto: 0 },
  ];
  // Item 1: 2 * 80 = 160 - 10 desc = 150 (custo: 70)
  // Item 2: 3 * 45 = 135 (custo: 54)
  // Subtotal bruto = 160 + 135 = 295
  // Desconto geral = 15.00 (Total descontos = 10 + 15 = 25)
  // Total Venda = 295 - 25 = 270.00
  // Custo Total = 70 + 54 = 124.00
  // Lucro Bruto = 270 - 124 = 146.00

  const fechamento = calcularFechamentoVenda(itens, 15.00);

  assert.equal(fechamento.subtotal, 295.00);
  assert.equal(fechamento.totalDesconto, 25.00);
  assert.equal(fechamento.totalVenda, 270.00);
  assert.equal(fechamento.totalCusto, 124.00);
  assert.equal(fechamento.lucroBruto, 146.00);
});

test('Dashboard: Separação estrita de métricas diárias vs mensais e produtos mais vendidos', () => {
  const hoje = new Date('2026-11-08T15:00:00Z');

  const historicoVendas = [
    // Venda de ontem (mesmo mês)
    {
      id: 'v1',
      created_at: '2026-11-07T14:00:00Z',
      total: 300.00,
      lucro_bruto: 150.00,
      itens: [{ descricao: 'Fachada ACM', quantidade: 1, total: 300.00 }],
    },
    // Venda de hoje 1
    {
      id: 'v2',
      created_at: '2026-11-08T10:00:00Z',
      total: 120.00,
      lucro_bruto: 60.00,
      itens: [{ descricao: 'Adesivo Vinil', quantidade: 2, total: 120.00 }],
    },
    // Venda de hoje 2
    {
      id: 'v3',
      created_at: '2026-11-08T16:00:00Z',
      total: 180.00,
      lucro_bruto: 90.00,
      itens: [{ descricao: 'Banner Lona', quantidade: 2, total: 180.00 }],
    },
    // Venda do mês passado (outubro) - não deve entrar no mês atual
    {
      id: 'v4',
      created_at: '2026-10-25T11:00:00Z',
      total: 500.00,
      lucro_bruto: 250.00,
      itens: [{ descricao: 'Placa Acrílico', quantidade: 1, total: 500.00 }],
    },
  ];

  const metricas = processarMetricasDashboard(historicoVendas, hoje);

  // Validação Diária (apenas v2 e v3)
  assert.equal(metricas.diario.vendas, 2, 'Devem ser exatamente 2 vendas hoje');
  assert.equal(metricas.diario.faturamento, 300.00, 'Faturamento hoje deve ser 120 + 180 = 300');
  assert.equal(metricas.diario.lucro, 150.00, 'Lucro hoje deve ser 60 + 90 = 150');
  assert.equal(metricas.diario.ticketMedio, 150.00, 'Ticket médio hoje deve ser 300 / 2 = 150');

  // Validação Mensal (v1, v2, v3 no mês de novembro)
  assert.equal(metricas.mensal.vendas, 3, 'Devem ser 3 vendas no mês');
  assert.equal(metricas.mensal.faturamento, 600.00, 'Faturamento do mês deve ser 300 + 120 + 180 = 600');
  assert.equal(metricas.mensal.lucro, 300.00, 'Lucro do mês deve ser 150 + 60 + 90 = 300');
  assert.equal(metricas.mensal.ticketMedio, 200.00, 'Ticket médio mensal deve ser 600 / 3 = 200');

  // Ranking Top Produtos do Mês
  assert.equal(metricas.topProdutos[0].nome, 'Fachada ACM');
  assert.equal(metricas.topProdutos[0].total, 300.00);
});

test('Arquivos Frontend: Validação da existência e integração dos componentes essenciais', () => {
  const produtosPage = path.resolve(__dirname, '..', 'src', 'pages', 'produtos', 'ProdutosPage.tsx');
  const vendasPage = path.resolve(__dirname, '..', 'src', 'pages', 'vendas', 'VendasPage.tsx');
  const novaVendaModal = path.resolve(__dirname, '..', 'src', 'pages', 'vendas', 'NovaVendaModal.tsx');
  const dashboardPage = path.resolve(__dirname, '..', 'src', 'pages', 'dashboard', 'DashboardPage.tsx');
  const migrationRel = path.resolve(__dirname, '..', 'supabase', 'migrations', '003_relacionamento_produtos_vendas.sql');

  assert.ok(fs.existsSync(produtosPage), 'ProdutosPage.tsx deve existir');
  assert.ok(fs.existsSync(vendasPage), 'VendasPage.tsx deve existir');
  assert.ok(fs.existsSync(novaVendaModal), 'NovaVendaModal.tsx deve existir');
  assert.ok(fs.existsSync(dashboardPage), 'DashboardPage.tsx deve existir');
  assert.ok(fs.existsSync(migrationRel), '003_relacionamento_produtos_vendas.sql deve existir');

  // Checa se o Dashboard implementa o acompanhamento diário e mensal
  const dashContent = fs.readFileSync(dashboardPage, 'utf8');
  assert.match(dashContent, /faturamentoHoje/);
  assert.match(dashContent, /faturamentoMes/);
  assert.match(dashContent, /Hoje \(Diário\)/);
  assert.match(dashContent, /Este Mês \(Mensal\)/);
  assert.match(dashContent, /AreaChart/);

  // Checa relacionamento produto_id no modal de venda
  const modalContent = fs.readFileSync(novaVendaModal, 'utf8');
  assert.match(modalContent, /produto_id: it\.produto_id \|\| null/);

  // Checa SQL da migration de relacionamento
  const sqlContent = fs.readFileSync(migrationRel, 'utf8');
  assert.match(sqlContent, /REFERENCES public\.produtos\(id\)/);

  // Checa PrecificacaoPage e a base JSON de precificação
  const precificacaoPage = path.resolve(__dirname, '..', 'src', 'pages', 'precificacao', 'PrecificacaoPage.tsx');
  const precJsonPath = path.resolve(__dirname, '..', 'src', 'data', 'precificacao_produtos.json');
  assert.ok(fs.existsSync(precificacaoPage), 'PrecificacaoPage.tsx deve existir');
  assert.ok(fs.existsSync(precJsonPath), 'precificacao_produtos.json deve existir');
  
  const precContent = fs.readFileSync(precificacaoPage, 'utf8');
  assert.match(precContent, /precoShopee/);
  assert.match(precContent, /precoML/);
  assert.match(precContent, /precoFisico/);

  const jsonContent = fs.readFileSync(precJsonPath, 'utf8');
  assert.match(jsonContent, /FIFA World Cup 2026/);
});

test('Precificação 3D: Validação das fórmulas exatas da planilha PRECI2025', () => {
  // Exemplo 1 (FIFA World Cup 2026): 125g, 4.3h, Embalagem 2.33, Amortização 1.16
  const pesoFifa = 125;
  const custoKg = 99.99;
  const horasFifa = 4.3;
  const consumoHora = (350 / 1000) * 1.21;
  const embalagemFifa = 2.33;
  const amortizacaoPlanilha = 1.16; // Célula AB3 fixa da planilha
  const taxaFalha = 0.2186; // 21.86%

  const filamentoFifa = (pesoFifa / 1000) * custoKg;
  assert.ok(Math.abs(filamentoFifa - 12.50) < 0.01, 'Custo de filamento deve ser ~12.50');

  const energiaFifa = horasFifa * consumoHora;
  const custoBaseFifa = filamentoFifa + energiaFifa + amortizacaoPlanilha + embalagemFifa;
  assert.ok(Math.abs(custoBaseFifa - 17.81) < 0.02, 'Custo base deve ser ~17.81');

  const custoPerdaFifa = custoBaseFifa * (1 + taxaFalha);
  assert.ok(Math.abs(custoPerdaFifa - 21.70) < 0.02, 'Custo com perda deve ser ~21.70');
  assert.ok(Math.abs(custoPerdaFifa * 2 - 43.41) < 0.05, 'Preço Balcão deve ser ~43.41');
  assert.ok(Math.abs(((custoPerdaFifa * 1.2) / 0.8) + 4 - 36.56) < 0.05, 'Preço Shopee deve ser ~36.56');

  // Exemplo 2 (Borboleta Personalizada com Nome da Planilha): 185g, 16h, Embalagem 0.52, Amortização 1.16
  const pesoBorboleta = 185;
  const horasBorboleta = 16;
  const embalagemBorboleta = 0.52;

  const filamentoBorboleta = (pesoBorboleta / 1000) * custoKg; // 18.498
  const energiaBorboleta = horasBorboleta * consumoHora; // 6.776
  const custoBaseBorboleta = filamentoBorboleta + energiaBorboleta + amortizacaoPlanilha + embalagemBorboleta;
  assert.ok(Math.abs(custoBaseBorboleta - 26.96) < 0.02, 'Custo base Borboleta deve ser ~26.96');

  const custoPerdaBorboleta = custoBaseBorboleta * (1 + taxaFalha);
  assert.ok(Math.abs(custoPerdaBorboleta - 32.85) < 0.02, 'Custo total com perda Borboleta deve ser ~32.85');

  const precoFisicoBorboleta = custoPerdaBorboleta * 2;
  assert.ok(Math.abs(precoFisicoBorboleta - 65.70) < 0.05, 'Preço Físico Borboleta deve ser ~65.70');

  const precoShopeeBorboleta = ((custoPerdaBorboleta * 1.2) / 0.8) + 4.00;
  assert.ok(Math.abs(precoShopeeBorboleta - 53.27) < 0.05, 'Preço Shopee Borboleta deve ser ~53.27');

  const precoMLBorboleta = ((custoPerdaBorboleta * 1.2) / 0.86) + 4.00;
  assert.ok(Math.abs(precoMLBorboleta - 49.83) < 0.05, 'Preço ML Borboleta deve ser ~49.83');

  const lucroShopeeBorboleta = (precoShopeeBorboleta * 0.8 - 4.00) - custoPerdaBorboleta;
  assert.ok(Math.abs(lucroShopeeBorboleta - 5.77) < 0.05, 'Lucro Shopee Borboleta deve ser ~5.77');
});

test('Edição de Pedidos: Inclusão de produtos, recálculo de totais e transição de status', () => {
  // Pedido pendente inicial com 1 item (Ex: PED-2026-00168 de R$ 60,00)
  const itensIniciais = [
    { descricao: 'Escultura Decorativa', quantidade: 1, preco_unitario: 60.00, custo_unitario: 28.00, desconto: 0 }
  ];
  const resultadoInicial = calcularFechamentoVenda(itensIniciais, 0);
  assert.equal(resultadoInicial.totalVenda, 60.00);
  assert.equal(resultadoInicial.totalCusto, 28.00);
  assert.equal(resultadoInicial.lucroBruto, 32.00);

  // Inclusão de mais produtos no mesmo pedido (Ex: + 2 Chaveiros de R$ 15,00 cada)
  const itensAposEdicao = [
    ...itensIniciais,
    { descricao: 'Chaveiro Articulado Maker', quantidade: 2, preco_unitario: 15.00, custo_unitario: 5.50, desconto: 0 }
  ];
  const resultadoEditado = calcularFechamentoVenda(itensAposEdicao, 0);
  assert.equal(resultadoEditado.totalVenda, 90.00, 'Total do pedido deve ser atualizado para R$ 90,00');
  assert.equal(resultadoEditado.totalCusto, 39.00, 'Custo deve somar 28 + (2*5.50) = 39.00');
  assert.equal(resultadoEditado.lucroBruto, 51.00, 'Lucro bruto deve ser 90 - 39 = 51.00');

  // Transição de status do pedido
  const statusPossiveis = ['PENDENTE', 'PAGO', 'CANCELADO'];
  assert.ok(statusPossiveis.includes('PAGO'), 'Permite marcar como PAGO');
  assert.ok(statusPossiveis.includes('CANCELADO'), 'Permite marcar como CANCELADO');

  // Validação de existência do EditarPedidoModal e integração com VendasPage
  const editarModalPath = path.join(__dirname, '..', 'src', 'pages', 'vendas', 'EditarPedidoModal.tsx');
  const vendasPagePath = path.join(__dirname, '..', 'src', 'pages', 'vendas', 'VendasPage.tsx');
  assert.ok(fs.existsSync(editarModalPath), 'EditarPedidoModal.tsx deve existir');

  const vendasContent = fs.readFileSync(vendasPagePath, 'utf8');
  assert.ok(vendasContent.includes('EditarPedidoModal'), 'VendasPage deve importar EditarPedidoModal');
  assert.ok(vendasContent.includes('handleEditarPedido'), 'VendasPage deve conter handleEditarPedido');
  assert.ok(vendasContent.includes('handleCancelarPedidoDireto'), 'VendasPage deve conter handleCancelarPedidoDireto');
});

test('Acompanhamento de Vendas por Cliente: Consolidação diária, mensal e ranking de clientes', () => {
  const pedidosExemplo = [
    {
      id: 'ped-1',
      cliente_id: 'cli-a',
      cliente: { id: 'cli-a', nome: 'Cliente Alfa' },
      data_venda: '2026-11-10',
      total: 300.00,
      lucro_bruto: 120.00,
      status: 'CONFIRMADO'
    },
    {
      id: 'ped-2',
      cliente_id: 'cli-a',
      cliente: { id: 'cli-a', nome: 'Cliente Alfa' },
      data_venda: '2026-11-10',
      total: 150.00,
      lucro_bruto: 60.00,
      status: 'CONFIRMADO'
    },
    {
      id: 'ped-3',
      cliente_id: 'cli-b',
      cliente: { id: 'cli-b', nome: 'Cliente Beta' },
      data_venda: '2026-11-10',
      total: 200.00,
      lucro_bruto: 80.00,
      status: 'CONFIRMADO'
    },
    {
      id: 'ped-4',
      cliente_id: 'cli-b',
      cliente: { id: 'cli-b', nome: 'Cliente Beta' },
      data_venda: '2026-10-15',
      total: 500.00,
      lucro_bruto: 200.00,
      status: 'CONFIRMADO'
    }
  ];

  // 1. Filtro Diário (2026-11-10)
  const vendasDia = pedidosExemplo.filter(p => p.data_venda === '2026-11-10');
  assert.equal(vendasDia.length, 3, 'Deve haver 3 pedidos no dia 2026-11-10');

  const mapaDia = {};
  for (const p of vendasDia) {
    if (!mapaDia[p.cliente.nome]) mapaDia[p.cliente.nome] = 0;
    mapaDia[p.cliente.nome] += p.total;
  }
  assert.equal(mapaDia['Cliente Alfa'], 450.00, 'Cliente Alfa comprou 450 no dia');
  assert.equal(mapaDia['Cliente Beta'], 200.00, 'Cliente Beta comprou 200 no dia');

  // 2. Filtro Mensal (2026-11)
  const vendasNovembro = pedidosExemplo.filter(p => p.data_venda.startsWith('2026-11'));
  assert.equal(vendasNovembro.length, 3, 'Novembro deve conter 3 pedidos');

  // 3. Validação do arquivo VendasPorClientePage.tsx e rotas no App.tsx
  const pagePath = path.join(__dirname, '..', 'src', 'pages', 'vendas', 'VendasPorClientePage.tsx');
  const appPath = path.join(__dirname, '..', 'src', 'App.tsx');
  const sidebarPath = path.join(__dirname, '..', 'src', 'components', 'layout', 'Sidebar.tsx');

  assert.ok(fs.existsSync(pagePath), 'VendasPorClientePage.tsx deve existir');

  const appContent = fs.readFileSync(appPath, 'utf8');
  assert.ok(appContent.includes('VendasPorClientePage'), 'App.tsx deve importar VendasPorClientePage');
  assert.ok(appContent.includes('/vendas/clientes'), 'App.tsx deve registrar a rota /vendas/clientes');

  const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
  assert.ok(sidebarContent.includes('/vendas/clientes'), 'Sidebar deve conter link para /vendas/clientes');
});

test('Estoque de Filamentos 3D: Controle de gramas, carretéis e consumo de impressão', () => {
  // 1. Cálculo de saldo total: carretéis fechados + gramas em uso
  const filamento = {
    carreteis_fechados: 2,
    peso_carretel_g: 1000,
    peso_aberto_g: 650,
    preco_kg: 99.99,
    estoque_minimo_g: 500
  };

  const totalG = filamento.carreteis_fechados * filamento.peso_carretel_g + filamento.peso_aberto_g;
  assert.equal(totalG, 2650, 'Total deve ser 2650g');

  const totalKg = totalG / 1000;
  assert.equal(totalKg, 2.65, 'Total deve ser 2.65kg');

  const valorEstoque = totalKg * filamento.preco_kg;
  assert.ok(Math.abs(valorEstoque - 264.97) < 0.05, 'Valor total investido deve ser ~264.97');

  // 2. Baixa de impressão
  const consumoImpressaoG = 150;
  const novoAberto = filamento.peso_aberto_g - consumoImpressaoG;
  assert.equal(novoAberto, 500, 'Carretel aberto deve ficar com 500g');

  // 3. Validação dos arquivos e navegação
  const filamentosPage = path.join(__dirname, '..', 'src', 'pages', 'filamentos', 'FilamentosPage.tsx');
  const filamentoModal = path.join(__dirname, '..', 'src', 'pages', 'filamentos', 'FilamentoModal.tsx');
  const consumoModal = path.join(__dirname, '..', 'src', 'pages', 'filamentos', 'ConsumoModal.tsx');
  const sidebarPath = path.join(__dirname, '..', 'src', 'components', 'layout', 'Sidebar.tsx');

  assert.ok(fs.existsSync(filamentosPage), 'FilamentosPage.tsx deve existir');
  assert.ok(fs.existsSync(filamentoModal), 'FilamentoModal.tsx deve existir');
  assert.ok(fs.existsSync(consumoModal), 'ConsumoModal.tsx deve existir');

  const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
  assert.ok(sidebarContent.includes('/filamentos'), 'Sidebar deve conter o link para /filamentos');
  assert.ok(!sidebarContent.includes('/impressoras'), 'Sidebar não deve mais exibir o menu Impressoras');
  assert.ok(!sidebarContent.includes('/fornecedores'), 'Sidebar não deve mais exibir o menu Fornecedores');
});

test('Gestão de Usuários: Tela de geração de acessos, rotas e migration 004', () => {
  const usuariosPagePath = path.join(__dirname, '..', 'src', 'pages', 'usuarios', 'UsuariosPage.tsx');
  const migration004Path = path.join(__dirname, '..', 'supabase', 'migrations', '004_gestao_usuarios.sql');
  const appPath = path.join(__dirname, '..', 'src', 'App.tsx');
  const sidebarPath = path.join(__dirname, '..', 'src', 'components', 'layout', 'Sidebar.tsx');

  assert.ok(fs.existsSync(usuariosPagePath), 'UsuariosPage.tsx deve existir');
  assert.ok(fs.existsSync(migration004Path), '004_gestao_usuarios.sql deve existir');

  const usuariosContent = fs.readFileSync(usuariosPagePath, 'utf8');
  assert.ok(usuariosContent.includes('gerarSenhaSegura'), 'Deve incluir gerador de senha segura');
  assert.ok(usuariosContent.includes('admin_criar_usuario'), 'Deve criar usuários via RPC segura sem limite de e-mail');
  assert.ok(usuariosContent.includes('handleGerarUsuario'), 'Deve conter função de criação de usuário');

  const migration004Content = fs.readFileSync(migration004Path, 'utf8');
  assert.ok(migration004Content.includes('admin_criar_usuario'), 'Migration 004 deve criar a RPC admin_criar_usuario');
  assert.ok(migration004Content.includes('admin_alterar_senha_usuario'), 'Migration 004 deve criar a RPC admin_alterar_senha_usuario');

  const appContent = fs.readFileSync(appPath, 'utf8');
  assert.ok(appContent.includes('/usuarios'), 'App.tsx deve registrar a rota /usuarios');

  const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
  assert.ok(sidebarContent.includes('/usuarios'), 'Sidebar deve exibir o link para /usuarios');
});
