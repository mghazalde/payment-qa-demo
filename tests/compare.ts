import type { Layer, Payment, Difference } from "./payment-types.js";

export function compare({ UI, API, DB }: Record<Layer, Payment>): Difference[] {
  const diffs: Difference[] = [];
  for (const [layer, surface] of [['UI', UI], ['API', API]] as const) {
    for (const field of ['id', 'amountMinor', 'currency', 'status'] as const) {
      if (surface[field] !== DB[field]) diffs.push({ layer, field, ledger: DB[field], actual: surface[field] });
    }
  }
  return diffs;
}

