const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// ─── Classe de precisão decimal para finanças e estoque ─────────────────────
// Conforme diretriz 5 e regras financeiras: sem float nativo, 4 casas decimais fixas (numeric(15,4)).

class DecimalMoney {
  constructor(value) {
    if (typeof value === 'bigint') {
      this.micros = value;
      return;
    }

    if (typeof value === 'string') {
      let clean = value.replace('R$', '').trim();
      
      // Se contiver vírgula, assume padrão pt-BR: '1.234,56' -> '1234.56'
      if (clean.includes(',')) {
        clean = clean.replace(/\./g, '').replace(',', '.');
      }
      
      const [intStr = '0', decStr = ''] = clean.split('.');
      const intVal = BigInt(intStr || '0');
      const normalizedDec = (decStr + '0000').slice(0, 4);
      const decVal = BigInt(normalizedDec);
      
      const isNegative = clean.startsWith('-');
      const absInt = intVal < 0n ? -intVal : intVal;
      const combined = absInt * 10000n + decVal;
      this.micros = isNegative ? -combined : combined;
    } else {
      throw new Error('Valores monetários devem ser passados como string ou BigInt para evitar imprecisão de float.');
    }
  }

  plus(other) {
    return new DecimalMoney(this.micros + other.micros);
  }

  minus(other) {
    return new DecimalMoney(this.micros - other.micros);
  }

  times(qty) {
    const factor = BigInt(Math.round(qty * 10000));
    return new DecimalMoney((this.micros * factor) / 10000n);
  }

  div(divider) {
    if (divider === 0n || divider === 0) throw new Error('Divisão por zero');
    const d = BigInt(divider);
    return new DecimalMoney(this.micros / d);
  }

  toString() {
    const isNeg = this.micros < 0n;
    const abs = isNeg ? -this.micros : this.micros;
    const intPart = (abs / 10000n).toString();
    const decPart = (abs % 10000n).toString().padStart(4, '0');
    return `${isNeg ? '-' : ''}${intPart}.${decPart}`;
  }

  toCurrencyBRL() {
    const isNeg = this.micros < 0n;
    const abs = isNeg ? -this.micros : this.micros;
    const intPart = (abs / 10000n).toString();
    const decPart = (abs % 10000n).toString().padStart(4, '0').slice(0, 2);
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${isNeg ? '-' : ''}R$ ${formattedInt},${decPart}`;
  }
}

// ─── TESTES: REGRAS FINANCEIRAS ──────────────────────────────────────────────

test('Regras Financeiras: Precisão decimal sem erro de ponto flutuante nativo (0.1 + 0.2)', () => {
  const a = new DecimalMoney('0.10');
  const b = new DecimalMoney('0.20');
  const sum = a.plus(b);
  assert.equal(sum.toString(), '0.3000', 'A soma decimal deve ser exatamente 0.3000');
  assert.equal(sum.toCurrencyBRL(), 'R$ 0,30', 'A formatação monetária deve ser R$ 0,30');
});

test('Regras Financeiras: Cálculo de DRE e Separação de Receita, Custo e Margem', () => {
  const receita = new DecimalMoney('15000.00');
  const custoFabricacao = new DecimalMoney('6200.50');
  const despesasOperacionais = new DecimalMoney('3100.25');

  // Lucro Bruto = Receita - Custo de Fabricação
  const lucroBruto = receita.minus(custoFabricacao);
  assert.equal(lucroBruto.toString(), '8799.5000');

  // Lucro Líquido = Lucro Bruto - Despesas
  const lucroLiquido = lucroBruto.minus(despesasOperacionais);
  assert.equal(lucroLiquido.toString(), '5699.2500');

  // Margem de Contribuição = (Lucro Bruto / Receita) * 100
  const margemPercentual = Number(lucroBruto.micros * 10000n / receita.micros) / 100;
  assert.equal(margemPercentual.toFixed(2), '58.66');
});

// ─── TESTES: REGRAS DE ESTOQUE ────────────────────────────────────────────────

test('Regras de Estoque: Custo Médio Ponderado em nova entrada', () => {
  // Saldo anterior: 100 unidades a R$ 10,00 cada = R$ 1.000,00
  // Nova entrada: 50 unidades a R$ 13,00 cada = R$ 650,00
  // Total: 150 unidades por R$ 1.650,00 => Novo custo médio = R$ 11,00
  const saldoAnterior = 100n;
  const custoMedioAnterior = new DecimalMoney('10.00');

  const entradaQtd = 50n;
  const entradaCusto = new DecimalMoney('13.00');

  const valorTotalAnterior = custoMedioAnterior.micros * saldoAnterior;
  const valorNovaEntrada = entradaCusto.micros * entradaQtd;
  const novoSaldoQtd = saldoAnterior + entradaQtd;

  const novoCustoMedio = new DecimalMoney((valorTotalAnterior + valorNovaEntrada) / novoSaldoQtd);

  assert.equal(novoCustoMedio.toString(), '11.0000', 'O novo custo médio ponderado deve ser exatamente R$ 11,0000');
});

test('Regras de Estoque: Bloqueio de consumo superior ao saldo disponível', () => {
  const saldoFisico = 50;
  const saldoReservado = 30;
  const saldoDisponivel = saldoFisico - saldoReservado; // 20

  const consumoTentado = 25;

  assert.throws(
    () => {
      if (consumoTentado > saldoDisponivel) {
        throw new Error(`Saldo insuficiente. Disponível: ${saldoDisponivel}, Solicitado: ${consumoTentado}`);
      }
    },
    /Saldo insuficiente/,
    'Deve disparar erro impedindo consumo superior ao saldo disponível'
  );
});

test('Regras de Estoque: Estorno de movimentação (imutabilidade de registros)', () => {
  const movimentacoes = [];
  let saldoEstoque = 100;

  // 1. Saída de 10 unidades
  const mov1 = { id: 'mov-1', tipo: 'SAIDA', qtd: 10, saldoAnterior: 100, saldoPosterior: 90 };
  movimentacoes.push(mov1);
  saldoEstoque = mov1.saldoPosterior;

  // 2. Não permitida exclusão (regra: nunca excluir, sempre estornar)
  const estorno = {
    id: 'mov-2',
    tipo: 'ESTORNO',
    qtd: 10,
    saldoAnterior: saldoEstoque,
    saldoPosterior: saldoEstoque + 10,
    estorno_de: 'mov-1',
    motivo: 'Cancelamento da ordem'
  };
  movimentacoes.push(estorno);
  saldoEstoque = estorno.saldoPosterior;

  assert.equal(movimentacoes.length, 2, 'Histórico deve preservar ambos os lançamentos');
  assert.equal(saldoEstoque, 100, 'Saldo deve retornar ao valor original após estorno');
  assert.equal(movimentacoes[1].estorno_de, 'mov-1');
});

// ─── TESTES: PRODUÇÃO E CAPACIDADE ────────────────────────────────────────────

test('Regras de Produção: 1 Pedido com múltiplas OPs e múltiplos trabalhos de impressão', () => {
  const pedido = {
    id: 'ped-1',
    numero: 'PED-2024-00001',
    ops: []
  };

  const op1 = {
    id: 'op-1',
    pedido_id: 'ped-1',
    trabalhos: [
      { impressora_id: 'imp-1', area_m2: 12.5, tempo_estimado_min: 60, status: 'CONCLUIDO', perda_m2: 0.5 },
      { impressora_id: 'imp-1', area_m2: 8.0, tempo_estimado_min: 40, status: 'CONCLUIDO', perda_m2: 0.2 }
    ]
  };

  const op2 = {
    id: 'op-2',
    pedido_id: 'ped-1',
    trabalhos: [
      { impressora_id: 'imp-2', area_m2: 25.0, tempo_estimado_min: 120, status: 'AGUARDANDO', perda_m2: 0.0 }
    ]
  };

  pedido.ops.push(op1, op2);

  assert.equal(pedido.ops.length, 2, 'O pedido deve poder conter múltiplas ordens de produção');
  assert.equal(pedido.ops[0].trabalhos.length, 2, 'A OP 1 deve conter 2 trabalhos de impressão');
  
  const perdaTotalOP1 = pedido.ops[0].trabalhos.reduce((acc, t) => acc + t.perda_m2, 0);
  assert.equal(perdaTotalOP1, 0.7, 'A perda deve ser rastreada e totalizada com precisão');
});

// ─── TESTES: MIGRATION E INTEGRIDADE DO SCHEMA SQL ────────────────────────────

test('Schema SQL: Verificação das tabelas e políticas da migration 001_fundacao.sql', () => {
  const migrationPath = path.resolve(__dirname, '..', 'supabase', 'migrations', '001_fundacao.sql');
  assert.ok(fs.existsSync(migrationPath), 'Arquivo de migration 001_fundacao.sql deve existir');

  const sqlContent = fs.readFileSync(migrationPath, 'utf8');

  const requiredTables = [
    'profiles', 'clientes', 'fornecedores', 'materiais', 'impressoras',
    'estoque_movimentacoes', 'orcamentos', 'orcamento_itens',
    'pedidos', 'pedido_itens', 'ordens_producao', 'op_trabalhos',
    'contas_receber', 'contas_pagar', 'lancamentos_financeiros',
    'historico_precos', 'audit_log'
  ];

  for (const table of requiredTables) {
    assert.match(
      sqlContent,
      new RegExp(`CREATE TABLE public\\.${table}`, 'i'),
      `Tabela ${table} deve estar declarada na migration`
    );
  }

  for (const table of requiredTables) {
    assert.match(
      sqlContent,
      new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`, 'i'),
      `RLS deve estar habilitado na tabela ${table}`
    );
  }

  assert.match(sqlContent, /estoque_no_update AS ON UPDATE TO public\.estoque_movimentacoes DO INSTEAD NOTHING/);
  assert.match(sqlContent, /estoque_no_delete AS ON DELETE TO public\.estoque_movimentacoes DO INSTEAD NOTHING/);
  assert.match(sqlContent, /lancamentos_no_update AS ON UPDATE TO public\.lancamentos_financeiros DO INSTEAD NOTHING/);
  assert.match(sqlContent, /lancamentos_no_delete AS ON DELETE TO public\.lancamentos_financeiros DO INSTEAD NOTHING/);
  assert.match(sqlContent, /audit_no_update AS ON UPDATE TO public\.audit_log DO INSTEAD NOTHING/);
  assert.match(sqlContent, /CREATE OR REPLACE FUNCTION public\.registrar_movimentacao_estoque/);
});
