import { beforeEach, describe, expect, it, vi } from "vitest";
import type { JobCard, Part } from "@/types";

vi.mock("@/lib/collection-sync", () => ({
  putCollectionDocument: vi.fn(async () => {}),
  postCollectionSnapshot: vi.fn(async () => {}),
  deleteCollectionDocument: vi.fn(async () => {}),
}));

import { useInventoryStore } from "@/store/inventory-store";
import { useJobCardStore } from "@/store/job-card-store";
import { getCanonicalStockSecondary } from "@/lib/inventory/multi-unit";

const PAIRS = [
  ["Litre", "ML", 1000],
  ["Kg", "GM", 1000],
  ["Box", "PCS", 100],
  ["Pack", "PCS", 10],
  ["Carton", "PCS", 24],
  ["Roll", "Sq.ft", 50],
] as const;

function partFor([primary, secondary, factor]: (typeof PAIRS)[number]): Part {
  return {
    id: "part",
    name: "Part",
    primaryUnit: primary,
    secondaryUnit: secondary,
    conversionFactor: factor,
    ...(primary === "Litre"
      ? { quantity: 0, stockQuantityMl: 5 * factor }
      : { quantity: 5, stockQuantitySecondary: 5 * factor }),
  } as Part;
}

/** A job that has reached Ready, so 2 small units are already taken from stock. */
function readyJob(pair: (typeof PAIRS)[number]) {
  useInventoryStore.setState({ parts: [partFor(pair)], stockMovements: [], branchStocks: [] });
  const job = {
    id: "job",
    jobNumber: "JC-1",
    status: "READY",
    services: [],
    parts: [{ partId: "part", name: "Part", quantity: 2, unit: pair[1] }],
  } as unknown as JobCard;
  expect(useInventoryStore.getState().applyDeductionForJobCardReady(job, "test").ok).toBe(true);
  useJobCardStore.setState({ jobCards: [{ ...job, inventoryConsumedAt: "2026-01-01T00:00:00.000Z" }] });
}

const stock = () => {
  const part = useInventoryStore.getState().parts[0];
  return { canonical: getCanonicalStockSecondary(part), count: part.quantity };
};

describe("stock on job card cancel and delete", () => {
  beforeEach(() => useJobCardStore.setState({ jobCards: [] }));

  it.each(PAIRS)("returns %s / %s stock when a Ready job is cancelled", async (...pair) => {
    const start = partFor(pair);
    readyJob(pair);
    await useJobCardStore.getState().updateJobCard("job", { status: "CANCELLED" });
    expect(stock()).toEqual({ canonical: getCanonicalStockSecondary(start), count: start.quantity });
  });

  it.each(PAIRS)("keeps %s / %s stock deducted when a Ready job is deleted", async (...pair) => {
    readyJob(pair);
    const afterReady = stock();
    await useJobCardStore.getState().deleteJobCard("job");
    expect(stock()).toEqual(afterReady);
  });
});
