import { describe, expect, it } from "vitest";
import type { Part } from "@/types";
import { convertPartQuantity, quantityToCanonicalSecondary } from "@/lib/inventory/multi-unit";

const oil = {
  id: "oil",
  primaryUnit: "Litre",
  secondaryUnit: "ML",
  conversionFactor: 1000,
  stockQuantityMl: 5000,
} as Part;

const filters = {
  id: "filters",
  primaryUnit: "Box",
  secondaryUnit: "PCS",
  conversionFactor: 10,
  quantity: 2,
} as Part;

describe("litre units on service parts", () => {
  it("converts the quantity when the unit is switched", () => {
    expect(convertPartQuantity(oil, 0.05, "Litre", "ML")).toBe(50);
    expect(convertPartQuantity(oil, 50, "ML", "Litre")).toBe(0.05);
    expect(convertPartQuantity(filters, 1, "Box", "PCS")).toBe(10);
  });

  it('deducts older "L" lines as litres, not millilitres', () => {
    expect(quantityToCanonicalSecondary(oil, 0.05, "L")).toBe(50);
    expect(quantityToCanonicalSecondary(oil, 0.05, "Litre")).toBe(50);
    expect(quantityToCanonicalSecondary(oil, 50, "ML")).toBe(50);
  });
});
