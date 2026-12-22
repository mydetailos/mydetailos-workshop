import type { BranchStock, Part, StockMovement } from "@/types";
import { getBranchCanonicalQty } from "@/lib/inventory/branch-stock";
import {
  getCanonicalStockSecondary,
  hasDualUnitPart,
  quantityToCanonicalSecondary,
} from "@/lib/inventory/multi-unit";
import { isMlTrackedPart, partStockValueInr } from "@/lib/inventory-units";
import { getPeriodBounds } from "@/lib/reports/report-period-presets";

function roundInr(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function amountOrDash(amount: number): number | null {
  const rounded = roundInr(amount);
  return rounded > 0 ? rounded : null;
}

/** Apply the same branch quantity mapping Inventory uses for on-hand value. */
export function scopePartsForStockValue(
  parts: Part[],
  branchStocks: BranchStock[],
  branchId: string | null
): Part[] {
  if (!branchId) return parts;
  return parts.map((part) => {
    const branchSecondaryQty = getBranchCanonicalQty(branchStocks, part, branchId);
    const cloned = { ...part };
    if (isMlTrackedPart(part)) {
      cloned.stockQuantityMl = branchSecondaryQty;
    } else {
      const cf = hasDualUnitPart(part) ? part.conversionFactor : 1;
      cloned.quantity = branchSecondaryQty / cf;
      if (cloned.stockQuantitySecondary != null) {
        cloned.stockQuantitySecondary = branchSecondaryQty;
      }
    }
    return cloned;
  });
}

export function currentInventoryStockValue(parts: Part[]): number {
  return roundInr(parts.reduce((sum, part) => sum + partStockValueInr(part), 0));
}

function partWithCanonicalQty(part: Part, canonical: number): Part {
  const qty = Math.max(0, canonical);
  if (isMlTrackedPart(part)) {
    return { ...part, stockQuantityMl: qty };
  }
  if (hasDualUnitPart(part) || part.stockQuantitySecondary != null) {
    const cf = part.conversionFactor > 0 ? part.conversionFactor : 1;
    return {
      ...part,
      stockQuantitySecondary: qty,
      quantity: qty / cf,
    };
  }
  return { ...part, quantity: qty };
}

function movementCanonicalDelta(part: Part, movement: StockMovement): number {
  if (
    movement.stockBeforeSecondary != null &&
    movement.stockAfterSecondary != null
  ) {
    return movement.stockAfterSecondary - movement.stockBeforeSecondary;
  }
  const canonical = quantityToCanonicalSecondary(part, movement.quantity, movement.unit);
  return movement.type === "IN" ? canonical : -canonical;
}

function scopedMovements(
  movements: StockMovement[],
  branchId: string | null
): StockMovement[] {
  if (!branchId) return movements;
  return movements.filter((m) => !m.branchId || m.branchId === branchId);
}

/** True when every on-hand part has a movement trail we can reverse. */
export function hasUsableStockHistory(parts: Part[], movements: StockMovement[]): boolean {
  if (movements.length === 0) return false;
  const moved = new Set(movements.map((m) => m.partId));
  return !parts.some((part) => getCanonicalStockSecondary(part) > 0 && !moved.has(part.id));
}

function reconstructStockValueAt(
  parts: Part[],
  movements: StockMovement[],
  at: Date
): number {
  const qtyByPart = new Map<string, number>();
  const partById = new Map(parts.map((part) => [part.id, part]));
  for (const part of parts) {
    qtyByPart.set(part.id, getCanonicalStockSecondary(part));
  }

  const later = [...movements]
    .filter((m) => new Date(m.createdAt).getTime() >= at.getTime())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  for (const movement of later) {
    const part = partById.get(movement.partId);
    if (!part) continue;
    const current = qtyByPart.get(part.id) ?? 0;
    qtyByPart.set(part.id, current - movementCanonicalDelta(part, movement));
  }

  let total = 0;
  for (const part of parts) {
    const reconstructed = partWithCanonicalQty(part, qtyByPart.get(part.id) ?? 0);
    total += partStockValueInr(reconstructed);
  }
  return roundInr(total);
}

export type ProfitLossStockAmounts = {
  opening: number | null;
  closing: number | null;
};

/**
 * Closing stock is current on-hand value.
 * Opening stock is reconstructed from stock history at the period start, or `-` when history is missing.
 * Empty inventory shows `-` on both lines.
 */
export function buildProfitLossStock(input: {
  parts: Part[];
  movements: StockMovement[];
  branchStocks?: BranchStock[];
  branchId?: string | null;
  period: string;
  now?: Date;
}): ProfitLossStockAmounts {
  const branchId = input.branchId ?? null;
  const scopedParts = scopePartsForStockValue(
    input.parts,
    input.branchStocks ?? [],
    branchId
  );
  const scopedMoves = scopedMovements(input.movements, branchId);
  const closingValue = currentInventoryStockValue(scopedParts);
  const closing = amountOrDash(closingValue);

  if (!hasUsableStockHistory(scopedParts, scopedMoves)) {
    return { opening: null, closing };
  }

  const { start } = getPeriodBounds(input.period, input.now ?? new Date());
  const openingValue = reconstructStockValueAt(scopedParts, scopedMoves, start);
  return { opening: amountOrDash(openingValue), closing };
}
