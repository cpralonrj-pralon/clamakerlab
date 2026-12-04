# CLA MAKER LAB — Gestão 360° (Controle de Vendas & Impressão 3D)

Sistema web completo de gestão comercial e operacional especializado para **Manufatura & Impressão 3D**, construído com **React + TypeScript + Vite + Tailwind CSS + Supabase**.

## Funcionalidades Principais

- **Dashboard Diário e Mensal**: Faturamento, lucro bruto, ticket médio, evolução diária em gráfico e ranking completo de produtos mais vendidos.
- **Vendas & Pedidos**: Registro de vendas com múltiplos itens vinculados ao catálogo, controle de pedidos **Pagos**, **Pendentes** e **Cancelados**, edição completa de pedidos (incluindo adicionar/remover itens) e baixa rápida de pagamento.
- **Acompanhamento de Vendas por Cliente (Dia e Mês)**: Análise diária e mensal de compras por cliente, gráficos interativos, ranking com participação percentual e ficha detalhada.
- **Catálogo de Produtos & Serviços**: Cadastro com geração automática de código sequencial (`PRD-XXXXX`), cálculo de lucro e margem bruta em tempo real.
- **Precificação 3D & Calculadora de Slicer**: Cálculo exato de custos de filamento, energia elétrica, amortização de máquina, embalagem, perda/refugo e preços sugeridos para **Balcão/Físico**, **Shopee** e **Mercado Livre**.
- **Controle de Estoque de Filamentos 3D**: Gestão visual de carretéis por cor e polímero (`PLA`, `PETG`, `ABS`, `TPU`, etc.), separação entre rolos lacrados e bobina em uso (em gramas), baixa por impressão, ajuste de balança e histórico de movimentações.
- **Gestão de Clientes**: Cadastro PF/PJ com busca automática de endereço via CEP.

## Tecnologias

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Radix UI, Lucide Icons, Recharts, React Hook Form + Zod, Zustand
- **Backend / Banco de Dados**: Supabase (PostgreSQL + Auth + RLS)
- **Testes**: Node.js Test Runner (`node --test`)

## Configuração Local

1. **Instale as dependências**:
   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente**:
   Copie `.env.example` para `.env.local` e preencha com as credenciais do seu projeto Supabase:
   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-publishable-ou-anon-key
   SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
   ```
   > **Importante**: Nunca versione o arquivo `.env.local`. Ele já está protegido no `.gitignore`.

3. **Aplique as migrations no Supabase**:
   Execute os arquivos SQL em `supabase/migrations/` em ordem numérica no SQL Editor do Supabase:
   - `001_fundacao.sql`
   - `002_produtos_e_vendas.sql`
   - `003_relacionamento_produtos_vendas.sql`

4. **Execute o servidor de desenvolvimento**:
   ```bash
   npm run dev
   ```

## Scripts Úteis

- `npm run dev` — Inicia o ambiente de desenvolvimento (Vite)
- `npm run build` — Compila TypeScript (`tsc -b`) e gera build de produção (`vite build`)
- `npm run preview` — Pré-visualiza o build de produção localmente
- `npm run lint` — Executa análise estática com ESLint
- `node --test tests/*.test.cjs` — Executa a suíte de testes unitários
