import { describe, expect, it } from "vitest";
import type { Part, StockMovement } from "@/types";
import { buildProfitLossStock } from "@/lib/reports/profit-loss-stock";

function makePart(overrides: Partial<Part> = {}): Part {
  return {
    id: "part-1",
    name: "QA Filter",
    sku: "QA-FLT-1",
    category: "Filters",
    quantity: 1,
    primaryUnit: "PCS",
    secondaryUnit: "PCS",
    conversionFactor: 1,
    unitPrice: 3600,
    reorderLevel: 1,
    supplier: "",
    lastRestocked: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeMovement(overrides: Partial<StockMovement> = {}): StockMovement {
  return {
    id: "sm-1",
    partId: "part-1",
    type: "IN",
    quantity: 1,
    unit: "PCS",
    reason: "Purchase",
    performedBy: "u1",
    createdAt: "2026-12-10T10:00:00.000Z",
    stockBeforeSecondary: 0,
    stockAfterSecondary: 1,
    ...overrides,
  };
}

describe("buildProfitLossStock", () => {
  const now = new Date("2026-12-22T12:00:00.000Z");

  it("shows dashes when the workshop has no stock", () => {
    expect(
      buildProfitLossStock({
        parts: [],
        movements: [],
        period: "fy",
        now,
      })
    ).toEqual({ opening: null, closing: null });
  });

  it("uses current on-hand value for closing stock and dashes opening when history is missing", () => {
    expect(
      buildProfitLossStock({
        parts: [makePart()],
        movements: [],
        period: "fy",
        now,
      })
    ).toEqual({ opening: null, closing: 3600 });
  });

  it("reconstructs opening stock from movements at the period start", () => {
    const result = buildProfitLossStock({
      parts: [makePart({ quantity: 1, unitPrice: 3600 })],
      movements: [
        makeMovement({
          createdAt: "2026-11-02T10:00:00.000Z",
          stockBeforeSecondary: 0,
          stockAfterSecondary: 2,
          quantity: 2,
        }),
        makeMovement({
          id: "sm-2",
          type: "OUT",
          quantity: 1,
          createdAt: "2026-12-05T10:00:00.000Z",
          stockBeforeSecondary: 2,
          stockAfterSecondary: 1,
        }),
      ],
      period: "custom:2026-12-01:2026-12-31",
      now,
    });

    expect(result.closing).toBe(3600);
    expect(result.opening).toBe(7200);
  });

  it("does not use the old sample stock figure", () => {
    const result = buildProfitLossStock({
      parts: [makePart()],
      movements: [makeMovement()],
      period: "fy",
      now,
    });
    expect(result.closing).not.toBe(190050.64);
    expect(result.opening).not.toBe(190050.64);
  });
});
