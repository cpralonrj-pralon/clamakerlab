import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import Decimal from 'decimal.js'

/** Combina classes Tailwind de forma segura */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Configuração global do Decimal.js ───────────────────────────────────────
Decimal.set({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
  toExpPos: 20,
  toExpNeg: -20,
})

/** Formata um valor para moeda BRL */
export function formatCurrency(value: number | string | Decimal): string {
  const d = new Decimal(value.toString())
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(d.toNumber())
}

/** Formata um número com casas decimais */
export function formatNumber(
  value: number | string | Decimal,
  decimals = 2
): string {
  const d = new Decimal(value.toString())
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(d.toNumber())
}

/** Formata data para pt-BR */
export function formatDate(date: string | Date | null): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('pt-BR').format(d)
}

/** Formata data e hora para pt-BR */
export function formatDateTime(date: string | Date | null): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

/** Converte string monetária "1.234,56" para Decimal */
export function parseCurrency(value: string): Decimal {
  const cleaned = value
    .replace(/[R$\s]/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  return new Decimal(cleaned || '0')
}

/** Soma segura usando Decimal */
export function sumDecimal(values: (number | string | Decimal)[]): Decimal {
  return values.reduce(
    (acc: Decimal, v) => acc.plus(new Decimal(v.toString())),
    new Decimal(0)
  )
}

/** Calcula percentual: (part / total) * 100 */
export function calcPercent(
  part: number | Decimal,
  total: number | Decimal
): Decimal {
  const p = new Decimal(part.toString())
  const t = new Decimal(total.toString())
  if (t.isZero()) return new Decimal(0)
  return p.div(t).times(100)
}

/** Gera uma string de ID curto para uso em labels */
export function shortId(id: string): string {
  return id.substring(0, 8).toUpperCase()
}
