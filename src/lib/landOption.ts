// Land option details (CRM corrections, items 4 and 5): the plot facing, the area in a unit and the
// asking price, from which the title, the readable area and price and the price breakup follow. The
// backend works them out the same way (kennix/landsourcing/services.py).

export const FACINGS = ['East', 'West', 'North', 'South', 'NE Corner', 'NW Corner', 'SE Corner', 'SW Corner'] as const
export type Facing = typeof FACINGS[number]

// The units the Sales meeting form uses for plot sizes.
export const AREA_UNITS = ['Sqyds', 'Sqft', 'Cents'] as const
export type AreaUnit = typeof AREA_UNITS[number]

/** Indian digit grouping: 12000000 → "₹1,20,00,000". */
export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export function formatArea(size: number): string {
  return size.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

/** "East facing · 250 Sqyds", "NE Corner · 250 Sqyds". */
export function optionTitle(facing: string, areaSize: number, areaUnit: string): string {
  const side = facing.includes('Corner') ? facing : `${facing} facing`
  return `${side} · ${formatArea(areaSize)} ${areaUnit}`
}

/** Asking price per unit of area: ₹1,20,00,000 for 250 Sqyds → "₹48,000 / Sqyds". */
export function priceBreakup(askingAmount: number, areaSize: number, areaUnit: string): string | null {
  if (!(askingAmount > 0) || !(areaSize > 0) || !areaUnit) return null
  return `${formatInr(askingAmount / areaSize)} / ${areaUnit}`
}

/** Digits only, so "1,20,00,000" and "12000000" both read as 12000000. */
export function parseAmount(text: string): number {
  const digits = text.replace(/[^\d]/g, '')
  return digits ? Number(digits) : 0
}
