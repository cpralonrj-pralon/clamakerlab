const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

// ─── Simulador Decimal de Estoque (numeric(15,4)) ────────────────────────────
class EstoqueManager {
  constructor(material) {
    this.material = {
      id: material.id,
      nome: material.nome,
      unidade: material.unidade,
      estoque_atual: BigInt(Math.round(Number(material.estoque_atual || 0) * 10000)),
      estoque_reservado: BigInt(Math.round(Number(material.estoque_reservado || 0) * 10000)),
      custo_medio: BigInt(Math.round(Number(material.custo_medio || 0) * 10000)),
    };
    this.movimentacoes = [];
  }

  getSaldoFisico() {
    return Number(this.material.estoque_atual) / 10000;
  }

  getSaldoReservado() {
    return Number(this.material.estoque_reservado) / 10000;
  }

  getSaldoDisponivel() {
    return Number(this.material.estoque_atual - this.material.estoque_reservado) / 10000;
  }

  getCustoMedio() {
    return Number(this.material.custo_medio) / 10000;
  }

  registrarMovimentacao(tipo, qtdNum, custoUnitarioNum = null, motivo = '', estornoDe = null) {
    const qtd = BigInt(Math.round(qtdNum * 10000));
    const saldoAnterior = this.material.estoque_atual;
    let saldoPosterior = saldoAnterior;
    let custoUnitario = custoUnitarioNum !== null 
      ? BigInt(Math.round(custoUnitarioNum * 10000))
      : this.material.custo_medio;

    if (tipo === 'ENTRADA') {
      saldoPosterior = saldoAnterior + qtd;
      // Recálculo do custo médio ponderado
      if (saldoAnterior > 0n && custoUnitarioNum !== null) {
        const valorAnterior = (saldoAnterior * this.material.custo_medio) / 10000n;
        const valorEntrada = (qtd * custoUnitario) / 10000n;
        this.material.custo_medio = ((valorAnterior + valorEntrada) * 10000n) / saldoPosterior;
      } else if (custoUnitarioNum !== null) {
        this.material.custo_medio = custoUnitario;
      }
      this.material.estoque_atual = saldoPosterior;

    } else if (['SAIDA', 'CONSUMO', 'PERDA'].includes(tipo)) {
      const disponivel = this.material.estoque_atual - this.material.estoque_reservado;
      if (qtd > disponivel) {
        throw new Error(`Saldo disponível insuficiente. Disponível: ${Number(disponivel) / 10000}, Solicitado: ${qtdNum}`);
      }
      saldoPosterior = saldoAnterior - qtd;
      this.material.estoque_atual = saldoPosterior;

    } else if (tipo === 'RESERVA') {
      const disponivel = this.material.estoque_atual - this.material.estoque_reservado;
      if (qtd > disponivel) {
        throw new Error(`Saldo insuficiente para reserva. Disponível: ${Number(disponivel) / 10000}, Solicitado: ${qtdNum}`);
      }
      this.material.estoque_reservado += qtd;
      saldoPosterior = saldoAnterior; // Reserva não altera saldo físico

    } else if (tipo === 'ESTORNO') {
      saldoPosterior = saldoAnterior + qtd;
      this.material.estoque_atual = saldoPosterior;
    }

    const mov = {
      id: `mov-${this.movimentacoes.length + 1}`,
      tipo,
      quantidade: qtdNum,
      custo_unitario: Number(custoUnitario) / 10000,
      saldo_anterior: Number(saldoAnterior) / 10000,
      saldo_posterior: Number(saldoPosterior) / 10000,
      motivo,
      estorno_de: estornoDe,
      created_at: new Date().toISOString()
    };

    this.movimentacoes.push(mov);
    return mov;
  }
}

// ─── TESTES AUTOMATIZADOS FASE 2 ──────────────────────────────────────────────

test('Fase 2: Custo Médio Ponderado em compras sucessivas com precisão decimal', () => {
  const manager = new EstoqueManager({
    id: 'mat-1',
    nome: 'Lona Frontlight 440g',
    unidade: 'M2',
    estoque_atual: 0,
    estoque_reservado: 0,
    custo_medio: 0
  });

  // 1ª Entrada: 100 m² a R$ 10,00/m² => Total R$ 1.000,00 | Custo médio = R$ 10,00
  manager.registrarMovimentacao('ENTRADA', 100, 10.00, 'NF 1001');
  assert.equal(manager.getSaldoFisico(), 100);
  assert.equal(manager.getCustoMedio().toFixed(2), '10.00');

  // 2ª Entrada: 50 m² a R$ 16,00/m² => Adiciona R$ 800,00
  // Total: 150 m² valendo R$ 1.800,00 => Novo custo médio = R$ 12,00
  manager.registrarMovimentacao('ENTRADA', 50, 16.00, 'NF 1002');
  assert.equal(manager.getSaldoFisico(), 150);
  assert.equal(manager.getCustoMedio().toFixed(2), '12.00');

  // 3ª Saída não afeta o custo médio unitário
  manager.registrarMovimentacao('CONSUMO', 30, null, 'OP-001');
  assert.equal(manager.getSaldoFisico(), 120);
  assert.equal(manager.getCustoMedio().toFixed(2), '12.00');
});

test('Fase 2: Bloqueio estrito de consumo ou saída superior ao saldo disponível', () => {
  const manager = new EstoqueManager({
    id: 'mat-2',
    nome: 'Tinta Solvente Amarela',
    unidade: 'L',
    estoque_atual: 50,
    estoque_reservado: 35, // 35 litros já reservados para produção
    custo_medio: 85.00
  });

  assert.equal(manager.getSaldoDisponivel(), 15);

  // Tentativa de consumir 20 L (físico tem 50, mas disponível só tem 15)
  assert.throws(() => {
    manager.registrarMovimentacao('CONSUMO', 20, null, 'Tentativa de consumo excessivo');
  }, /Saldo disponível insuficiente/);

  // Saída de 10 L é permitida (fica 5 L disponível)
  manager.registrarMovimentacao('CONSUMO', 10, null, 'OP-002');
  assert.equal(manager.getSaldoFisico(), 40);
  assert.equal(manager.getSaldoDisponivel(), 5);
});

test('Fase 2: Segregação de Reserva para Produção sem alteração física prematura', () => {
  const manager = new EstoqueManager({
    id: 'mat-3',
    nome: 'Chapa PS 2mm',
    unidade: 'UN',
    estoque_atual: 80,
    estoque_reservado: 0,
    custo_medio: 45.00
  });

  // Reserva de 25 chapas para fila de impressão
  manager.registrarMovimentacao('RESERVA', 25, null, 'Reserva OP-003');
  assert.equal(manager.getSaldoFisico(), 80, 'Estoque físico não deve diminuir na reserva');
  assert.equal(manager.getSaldoReservado(), 25, 'Estoque reservado deve registrar as 25 unidades');
  assert.equal(manager.getSaldoDisponivel(), 55, 'Estoque disponível deve ser 80 - 25 = 55');
});

test('Fase 2: Registro de Perdas de Impressão e rastreamento de desperdício', () => {
  const manager = new EstoqueManager({
    id: 'mat-4',
    nome: 'Vinil Adesivo Brilho',
    unidade: 'M2',
    estoque_atual: 100,
    estoque_reservado: 0,
    custo_medio: 18.00
  });

  // Registro de perda por erro de impressão
  const movPerda = manager.registrarMovimentacao('PERDA', 4.5, null, 'Erro de registro cabeçote Roland');
  assert.equal(movPerda.tipo, 'PERDA');
  assert.equal(movPerda.quantidade, 4.5);
  assert.equal(manager.getSaldoFisico(), 95.5);
  assert.match(movPerda.motivo, /cabeçote/i);
});

test('Fase 2: Estorno por contrapartida e imutabilidade de registros', () => {
  const manager = new EstoqueManager({
    id: 'mat-5',
    nome: 'Fita Dupla Face VHB',
    unidade: 'RL',
    estoque_atual: 10,
    estoque_reservado: 0,
    custo_medio: 50.00
  });

  // 1. Saída de 3 rolos
  const movOriginal = manager.registrarMovimentacao('SAIDA', 3, null, 'Baixa indevida');
  assert.equal(manager.getSaldoFisico(), 7);

  // 2. Estorno da saída (contrapartida)
  const movEstorno = manager.registrarMovimentacao('ESTORNO', 3, null, `Estorno da ${movOriginal.id}`, movOriginal.id);
  assert.equal(manager.getSaldoFisico(), 10, 'Saldo deve ser recomposto exatamente');
  assert.equal(movEstorno.estorno_de, movOriginal.id, 'Deve guardar referência ao registro original');
  assert.equal(manager.movimentacoes.length, 2, 'Ambos os registros devem ser preservados para auditoria');
});

test('Fase 2: Verificação de existência dos componentes visuais de Estoque', () => {
  const estoquePage = path.resolve(__dirname, '..', 'src', 'pages', 'estoque', 'EstoquePage.tsx');
  const movModal = path.resolve(__dirname, '..', 'src', 'pages', 'estoque', 'MovimentacaoModal.tsx');
  const estornoModal = path.resolve(__dirname, '..', 'src', 'pages', 'estoque', 'EstornoModal.tsx');

  assert.ok(fs.existsSync(estoquePage), 'EstoquePage.tsx deve existir');
  assert.ok(fs.existsSync(movModal), 'MovimentacaoModal.tsx deve existir');
  assert.ok(fs.existsSync(estornoModal), 'EstornoModal.tsx deve existir');

  const pageContent = fs.readFileSync(estoquePage, 'utf8');
  assert.match(pageContent, /estoque_movimentacoes/);
  assert.match(pageContent, /Posição de Estoque/);
  assert.match(pageContent, /Extrato e Movimentações/);

  const movContent = fs.readFileSync(movModal, 'utf8');
  assert.match(movContent, /registrar_movimentacao_estoque/);
  assert.match(movContent, /RESERVA/);
  assert.match(movContent, /PERDA/);
});
