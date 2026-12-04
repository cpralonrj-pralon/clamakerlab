const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// ─── Validador de dados para Fornecedor ────────────────────────────────────────
function validarFornecedor(dados) {
  if (!dados.nome || dados.nome.trim().length < 2) {
    throw new Error('Nome do fornecedor deve ter no mínimo 2 caracteres');
  }
  if (dados.email && !dados.email.includes('@')) {
    throw new Error('E-mail do fornecedor é inválido');
  }
  if (dados.status && !['ATIVO', 'INATIVO'].includes(dados.status)) {
    throw new Error('Status do fornecedor inválido');
  }
  return true;
}

// ─── Validador e cálculos para Material ───────────────────────────────────────
function calcularPosicaoEstoque(material) {
  const atual = BigInt(Math.round(Number(material.estoque_atual || 0) * 10000));
  const reservado = BigInt(Math.round(Number(material.estoque_reservado || 0) * 10000));
  const minimo = BigInt(Math.round(Number(material.estoque_minimo || 0) * 10000));

  const disponivel = atual - reservado;
  const repor = atual <= minimo;

  return {
    disponivel: Number(disponivel) / 10000,
    alertaReposicao: repor
  };
}

function validarMaterial(dados) {
  if (!dados.nome || dados.nome.trim().length < 2) {
    throw new Error('Nome do material deve ter no mínimo 2 caracteres');
  }
  const custo = Number(dados.custo_medio);
  if (isNaN(custo) || custo < 0) {
    throw new Error('Custo médio não pode ser negativo');
  }
  const estMin = Number(dados.estoque_minimo);
  if (isNaN(estMin) || estMin < 0) {
    throw new Error('Estoque mínimo não pode ser negativo');
  }
  const categoriasValidas = ['SUBSTRATO', 'TINTA', 'ACABAMENTO', 'EMBALAGEM', 'CONSUMIVEL', 'OUTRO'];
  if (!categoriasValidas.includes(dados.categoria)) {
    throw new Error(`Categoria ${dados.categoria} inválida`);
  }
  const unidadesValidas = ['UN', 'M', 'M2', 'KG', 'L', 'ML', 'G', 'CX', 'RL', 'FLS'];
  if (!unidadesValidas.includes(dados.unidade)) {
    throw new Error(`Unidade ${dados.unidade} inválida`);
  }
  return true;
}

// ─── Validador para Impressora ────────────────────────────────────────────────
function validarImpressora(dados) {
  if (!dados.nome || dados.nome.trim().length < 2) {
    throw new Error('Nome do equipamento deve ter no mínimo 2 caracteres');
  }
  const custoM2 = Number(dados.custo_por_m2);
  if (isNaN(custoM2) || custoM2 < 0) {
    throw new Error('Custo operacional por m² não pode ser negativo');
  }
  if (dados.largura_max_mm && Number(dados.largura_max_mm) <= 0) {
    throw new Error('Largura máxima deve ser positiva');
  }
  return true;
}

// ─── TESTES FASE 1 ────────────────────────────────────────────────────────────

test('Fase 1: Cadastro de Fornecedor - Validação de campos obrigatórios e formato de e-mail', () => {
  const fornecedorValido = {
    nome: 'Vinil & Cia Distribuidora',
    email: 'vendas@vinilecia.com.br',
    cnpj: '12.345.678/0001-90',
    status: 'ATIVO'
  };
  assert.equal(validarFornecedor(fornecedorValido), true);

  assert.throws(() => {
    validarFornecedor({ nome: 'A' });
  }, /mínimo 2 caracteres/);

  assert.throws(() => {
    validarFornecedor({ nome: 'Distribuidora', email: 'email_invalido' });
  }, /E-mail do fornecedor é inválido/);
});

test('Fase 1: Cadastro de Material - Validação de categoria, unidade e custo médio', () => {
  const materialValido = {
    nome: 'Lona Frontlight 440g Fosca',
    categoria: 'SUBSTRATO',
    unidade: 'M2',
    custo_medio: '14.50',
    estoque_minimo: '50.00'
  };
  assert.equal(validarMaterial(materialValido), true);

  assert.throws(() => {
    validarMaterial({
      nome: 'Tinta Solvente Ciano',
      categoria: 'CATEGORIA_INEXISTENTE',
      unidade: 'L',
      custo_medio: '120.00',
      estoque_minimo: '5.00'
    });
  }, /Categoria CATEGORIA_INEXISTENTE inválida/);

  assert.throws(() => {
    validarMaterial({
      nome: 'Ilhós Metálico',
      categoria: 'ACABAMENTO',
      unidade: 'UN',
      custo_medio: '-1.50',
      estoque_minimo: '100'
    });
  }, /Custo médio não pode ser negativo/);
});

test('Fase 1: Estoque de Material - Cálculo de saldo disponível e alerta de ponto de pedido', () => {
  // Cenário 1: Estoque normal
  const matNormal = {
    estoque_atual: '150.00',
    estoque_reservado: '30.00',
    estoque_minimo: '50.00'
  };
  const res1 = calcularPosicaoEstoque(matNormal);
  assert.equal(res1.disponivel, 120.00);
  assert.equal(res1.alertaReposicao, false);

  // Cenário 2: Estoque abaixo do mínimo
  const matBaixo = {
    estoque_atual: '45.00',
    estoque_reservado: '10.00',
    estoque_minimo: '50.00'
  };
  const res2 = calcularPosicaoEstoque(matBaixo);
  assert.equal(res2.disponivel, 35.00);
  assert.equal(res2.alertaReposicao, true, 'Deve alertar necessidade de reposição');
});

test('Fase 1: Cadastro de Impressoras - Validação de custo por m² e largura máxima', () => {
  const impressoraValida = {
    nome: 'Plotter Roland TrueVIS SG3-540',
    largura_max_mm: 1600,
    capacidade_diaria_m2: '120.00',
    custo_por_m2: '8.75',
    ativa: true
  };
  assert.equal(validarImpressora(impressoraValida), true);

  assert.throws(() => {
    validarImpressora({
      nome: 'Plotter Mimaki',
      custo_por_m2: '-5.00'
    });
  }, /Custo operacional por m² não pode ser negativo/);

  assert.throws(() => {
    validarImpressora({
      nome: 'Plotter Mimaki',
      custo_por_m2: '10.00',
      largura_max_mm: -100
    });
  }, /Largura máxima deve ser positiva/);
});

test('Fase 1: Verificação de existência dos componentes visuais criados', () => {
  const fornecedoresPage = path.resolve(__dirname, '..', 'src', 'pages', 'fornecedores', 'FornecedoresPage.tsx');
  const materiaisPage = path.resolve(__dirname, '..', 'src', 'pages', 'materiais', 'MateriaisPage.tsx');
  const impressorasPage = path.resolve(__dirname, '..', 'src', 'pages', 'impressoras', 'ImpressorasPage.tsx');

  assert.ok(fs.existsSync(fornecedoresPage), 'FornecedoresPage.tsx deve existir');
  assert.ok(fs.existsSync(materiaisPage), 'MateriaisPage.tsx deve existir');
  assert.ok(fs.existsSync(impressorasPage), 'ImpressorasPage.tsx deve existir');

  // Checa importações de Supabase e integração
  const contentMat = fs.readFileSync(materiaisPage, 'utf8');
  assert.match(contentMat, /supabase\.from\('materiais'\)/);
  assert.match(contentMat, /categoriaLabels/);

  const contentForn = fs.readFileSync(fornecedoresPage, 'utf8');
  assert.match(contentForn, /supabase\.from\('fornecedores'\)/);
  assert.match(contentForn, /handleCepBlur/);

  const contentImp = fs.readFileSync(impressorasPage, 'utf8');
  assert.match(contentImp, /supabase\.from\('impressoras'\)/);
});
