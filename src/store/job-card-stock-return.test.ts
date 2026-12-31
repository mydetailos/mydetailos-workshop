import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Invoice, JobCard, Part } from "@/types";

vi.mock("@/lib/collection-sync", () => ({
  putCollectionDocument: vi.fn(async () => {}),
  postCollectionSnapshot: vi.fn(async () => {}),
  deleteCollectionDocument: vi.fn(async () => {}),
}));

vi.mock("@/lib/domain-data-loader", () => ({
  revalidateDomainResources: vi.fn(async () => {}),
  invalidateDomainResources: vi.fn(),
}));

import { deleteCollectionDocument, postCollectionSnapshot } from "@/lib/collection-sync";
import { revalidateDomainResources } from "@/lib/domain-data-loader";
import { useCashBankStore } from "@/store/cash-bank-store";
import { useInvoiceStore } from "@/store/invoice-store";
import { buildDaybookRows } from "@/lib/reports/transaction-report-data";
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

  it("leaves delete cleanup to the server and reloads stock", async () => {
    readyJob(PAIRS[0]);
    useInvoiceStore.setState({
      invoices: [
        { id: "inv-1", jobCardId: "job" },
        { id: "inv-2", jobCardId: "job" },
        { id: "inv-3", jobCardId: "other" },
      ] as Invoice[],
    });
    await useJobCardStore.getState().deleteJobCard("job");
    expect(deleteCollectionDocument).toHaveBeenCalledWith("jobCards", "job");
    expect(useInvoiceStore.getState().invoices.map((inv) => inv.id)).toEqual(["inv-3"]);
    expect(revalidateDomainResources).toHaveBeenCalledWith(
      expect.arrayContaining(["parts", "stockMovements", "branchStocks", "cashBank", "invoices"])
    );
  });

  it("removes the job payment from the daybook", async () => {
    readyJob(PAIRS[0]);
    useInvoiceStore.setState({
      invoices: [
        {
          id: "inv-1",
          jobCardId: "job",
          invoiceNumber: "INV-1",
          customerName: "Asha",
          status: "PAID",
          payments: [{ id: "pay-1", invoiceId: "inv-1", amount: 500, method: "CASH", paidAt: "2026-08-18T10:00:00.000Z" }],
        },
      ] as Invoice[],
    });
    useCashBankStore.setState({
      accounts: [{ id: "cash", type: "cash", displayName: "Cash in Hand", balance: 500 }],
      transactions: [
        {
          id: "txn-1",
          accountId: "cash",
          date: "2026-08-18",
          rowType: "ADJUST_ADD",
          party: "Asha",
          received: 500,
          balanceAfter: 500,
          notes: "Payment received for INV-1",
        },
        {
          id: "txn-keep",
          accountId: "cash",
          date: "2026-08-18",
          rowType: "ADJUST_ADD",
          party: "Other",
          received: 100,
          balanceAfter: 600,
          notes: "Payment received for INV-2",
        },
      ],
    });
    const before = buildDaybookRows(
      useInvoiceStore.getState().invoices,
      [],
      useCashBankStore.getState().transactions,
      "custom:2026-08-01:2026-08-31",
      "All Transactions"
    );
    expect(before.rows.some((row) => row.txnNo === "pay-1")).toBe(true);
    expect(before.rows.some((row) => row.txnNo === "txn-1")).toBe(true);

    await useJobCardStore.getState().deleteJobCard("job");

    const after = buildDaybookRows(
      useInvoiceStore.getState().invoices,
      [],
      useCashBankStore.getState().transactions,
      "custom:2026-08-01:2026-08-31",
      "All Transactions"
    );
    expect(after.rows.some((row) => row.txnNo === "pay-1" || row.txnNo === "txn-1")).toBe(false);
    expect(after.rows.some((row) => row.txnNo === "txn-keep")).toBe(true);
  });

  it("waits for an in-flight stock save before deleting", async () => {
    let finishSave = () => {};
    vi.mocked(postCollectionSnapshot).mockImplementationOnce(
      () => new Promise<void>((resolve) => (finishSave = resolve))
    );
    vi.mocked(deleteCollectionDocument).mockClear();
    useInventoryStore.setState({ hydratedCollections: { stockMovements: true } });
    readyJob(PAIRS[0]);
    const deleting = useJobCardStore.getState().deleteJobCard("job");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(deleteCollectionDocument).not.toHaveBeenCalled();
    finishSave();
    await deleting;
    expect(deleteCollectionDocument).toHaveBeenCalledWith("jobCards", "job");
    useInventoryStore.setState({ hydratedCollections: {} });
  });
});
