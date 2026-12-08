// Amounts of an estimate / invoice, always worked out on the server so they cannot be tampered with.
const round2 = (n: number) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)

export interface DocumentLine { quantity?: unknown; mrp?: unknown; tax?: unknown; [key: string]: unknown }

/**
 * line:  tax amount = quantity x mrp x tax%,  amount = quantity x mrp + tax amount
 * total: sub total = sum of line amounts
 *        discount amount = discount% of sub total (or the flat amount)
 *        TDS amount = TDS% of (sub total - discount)
 *        grand total = sub total - discount - TDS + adjustment
 * Only applies when the request carries `details` (a partial update without them is left alone).
 */
export function withTotals(data: Record<string, any>, childKey = 'details'): Record<string, unknown> {
  const lines: DocumentLine[] | undefined = data[childKey]
  if (!Array.isArray(lines)) return data

  const details = lines.map((line) => {
    const base = num(line.quantity) * num(line.mrp)
    const taxAmount = round2((base * num(line.tax)) / 100)
    return { ...line, taxAmount, amount: round2(base + taxAmount) }
  })
  const subTotal = round2(details.reduce((sum, line) => sum + line.amount, 0))
  const discount = num(data.discount)
  const discountAmount = round2(data.discountType === 'AMOUNT' ? discount : (subTotal * discount) / 100)
  const tdsAmount = round2(((subTotal - discountAmount) * num(data.tds)) / 100)
  const grandTotal = round2(subTotal - discountAmount - tdsAmount + num(data.adjustment))
  return { ...data, [childKey]: details, subTotal, discountAmount, tdsAmount, grandTotal }
}
