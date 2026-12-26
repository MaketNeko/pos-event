import type { Product, ProductSet } from '../types'

/** Max number of a fixed combo that can be sold given component stock. */
export function setAvailable(set: ProductSet, products: Product[]): number {
  if (set.type !== 'fixed' || !set.items?.length) return 0
  let min = Infinity
  for (const c of set.items) {
    const p = products.find((x) => x.id === c.productId)
    if (!p || c.qty <= 0) return 0
    min = Math.min(min, Math.floor(p.stock / c.qty))
  }
  return min === Infinity ? 0 : min
}

export interface MixResult {
  discount: number
  perSet: { set: ProductSet; bundles: number; saved: number }[]
}

/**
 * Mix & match: every N eligible units are charged the bundle price; units left
 * over stay at normal price. The most expensive units are bundled first (best
 * deal for the customer). A unit counts toward ONE promo only, so when promos
 * share products we pick the split that saves the customer more.
 */
export function computeMix(
  mixSets: ProductSet[],
  cart: Record<string, number>,
  products: Product[],
): MixResult {
  const priceOf = new Map(products.map((p) => [p.id, p.price]))
  const mixes = mixSets
    .filter((s) => s.type === 'mix' && !!s.n && s.n > 0)
    .map((set) => ({
      set,
      n: set.n as number,
      ids: [...new Set(set.productIds ?? [])]
        .filter((id) => priceOf.has(id) && (cart[id] ?? 0) > 0)
        .sort((a, b) => priceOf.get(b)! - priceOf.get(a)!),
    }))

  // Best next bundle of one promo from the units still free (null = no gain).
  const nextBundle = (m: (typeof mixes)[number], left: Record<string, number>) => {
    const take: Record<string, number> = {}
    let need = m.n
    let sum = 0
    for (const id of m.ids) {
      const k = Math.min(need, left[id] ?? 0)
      if (k <= 0) continue
      take[id] = k
      sum += k * priceOf.get(id)!
      need -= k
    }
    return need === 0 && sum > m.set.price ? { m, take, saved: sum - m.set.price } : null
  }

  // Fill `first` as far as it goes, then keep taking whichever bundle saves most.
  const run = (first: (typeof mixes)[number] | null): MixResult => {
    const left = { ...cart }
    const acc = new Map<string, MixResult['perSet'][number]>()
    for (;;) {
      let best = first && nextBundle(first, left)
      if (!best) {
        first = null
        for (const m of mixes) {
          const b = nextBundle(m, left)
          if (b && (!best || b.saved > best.saved)) best = b
        }
      }
      if (!best) break
      for (const id in best.take) left[id] -= best.take[id]
      const row = acc.get(best.m.set.id) ?? { set: best.m.set, bundles: 0, saved: 0 }
      row.bundles++
      row.saved += best.saved
      acc.set(best.m.set.id, row)
    }
    const perSet = [...acc.values()]
    return { discount: Math.round(perSet.reduce((a, r) => a + r.saved, 0)), perSet }
  }

  // ponytail: greedy per starting promo — never worse than any single promo, but
  // with 3+ overlapping promos it may miss the very best split. Search all splits if that matters.
  return [null, ...mixes].map(run).reduce((a, b) => (b.discount > a.discount ? b : a))
}
