"use client";

import { create } from "zustand";
import { toast } from "sonner";
import type { JobCard, PaginationParams } from "@/types";
import { deleteCollectionDocument, putCollectionDocument } from "@/lib/collection-sync";
import { apiGet, ApiError } from "@/lib/api-client";
import { refreshJobCardFromServer } from "@/lib/job-card-inspection-photo-upload";
import { syncPickupFromJobCard } from "@/lib/sync-pickup-from-job-card";
import { jobCardUpdateAllowed } from "@/lib/job-card-edit-policy";
import { evaluateJobCardPricingWrite } from "@/lib/job-card-pricing-rbac";
import { userHasPermission } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";
import { useInvoiceStore } from "@/store/invoice-store";

interface JobCardStore {
  jobCards: JobCard[];
  jobCardsLoading: boolean;
  jobCardsError: string | null;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isInitialLoaded: boolean;

  fetchPaginatedJobCards: (params: PaginationParams, append?: boolean) => Promise<void>;
  addJobCard: (jobCard: JobCard) => Promise<void>;
  updateJobCard: (id: string, updates: Partial<JobCard>) => Promise<boolean>;
  deleteJobCard: (id: string) => Promise<void>;
  getNextJobNumber: () => string;
}

export const useJobCardStore = create<JobCardStore>((set, get) => ({
  jobCards: [],
  jobCardsLoading: false,
  jobCardsError: null,
  total: 0,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  isInitialLoaded: false,

  fetchPaginatedJobCards: async (params, append = false) => {
    set({ jobCardsLoading: true, jobCardsError: null });
    try {
      const query = new URLSearchParams();
      query.append("page", params.page.toString());
      query.append("pageSize", params.pageSize.toString());
      if (params.search) query.append("search", params.search);
      if (params.sortBy) query.append("sortBy", params.sortBy);
      if (params.sortDir) query.append("sortDir", params.sortDir);
      if (params.filters) {
        Object.entries(params.filters).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== "") {
            query.append(k, String(v));
          }
        });
      }

      const data = await apiGet<{ 
        items: JobCard[]; 
        metadata?: { total: number; page: number; pageSize: number; totalPages: number } 
      }>(`/api/collections/jobCards?${query.toString()}`);
      
      const newItems = data.items;
      
      set((state) => ({ 
        jobCards: append ? [...state.jobCards, ...newItems] : newItems, 
        jobCardsLoading: false,
        isInitialLoaded: true,
        total: data.metadata?.total ?? (append ? state.total + newItems.length : newItems.length),
        page: data.metadata?.page ?? params.page,
        pageSize: data.metadata?.pageSize ?? params.pageSize,
        totalPages: data.metadata?.totalPages ?? 1,
      }));
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Failed to load job cards";
      set({ jobCardsError: message, jobCardsLoading: false });
    }
  },

  addJobCard: async (jobCard) => {
    await putCollectionDocument("jobCards", jobCard.id, jobCard);
    set((state) => ({
      jobCards: [jobCard, ...state.jobCards.filter((jc) => jc.id !== jobCard.id)],
    }));
    // Re-fetch from server so secureToken (server-signed) is populated immediately,
    // enabling "Customer Photos" sharing without requiring a page reload.
    refreshJobCardFromServer(jobCard.id).catch(() => {
      // Non-critical: token will be available on next full page load
    });
  },

  updateJobCard: async (id, updates) => {
    const prev = get().jobCards.find((jc) => jc.id === id);
    if (!prev) return false;
    if (!jobCardUpdateAllowed(prev, updates)) {
      toast.error("This job card can no longer be edited");
      return false;
    }
    // Stock is returned when a job that already took it (at Ready) is cancelled.
    const returnStock =
      updates.status === "CANCELLED" && prev.status !== "CANCELLED" && !!prev.inventoryConsumedAt;
    const next = { ...prev, ...updates, ...(returnStock ? { inventoryConsumedAt: undefined } : {}) };
    const user = useAuthStore.getState().user;
    const hasInvoice = useInvoiceStore.getState().invoices.some((inv) => inv.jobCardId === id);
    const pricingDecision = evaluateJobCardPricingWrite({
      hasPricingPermission: userHasPermission(user, "JOB_CARD_PRICING"),
      prev,
      next,
      hasInvoice,
    });
    if (!pricingDecision.ok) {
      toast.error(
        pricingDecision.reason === "MISSING_PERMISSION"
          ? "You do not have permission to change job card prices"
          : pricingDecision.message
      );
      return false;
    }
    // Apply locally first so same-click flows (e.g. deliver + invoice) see the new status.
    set((state) => ({
      jobCards: state.jobCards.map((jc) => (jc.id === id ? next : jc)),
    }));
    if (updates.status) {
      syncPickupFromJobCard(id, next.status);
    }
    try {
      await putCollectionDocument("jobCards", id, next);
    } catch (err) {
      set((state) => ({
        jobCards: state.jobCards.map((jc) => (jc.id === id ? prev : jc)),
      }));
      if (updates.status) {
        syncPickupFromJobCard(id, prev.status);
      }
      throw err;
    }
    if (returnStock) {
      const { useInventoryStore } = await import("@/store/inventory-store");
      useInventoryStore.getState().revertDeductionForJobCard(id, prev.jobNumber);
    }
    return true;
  },

  deleteJobCard: async (id) => {
    // The server also returns used stock and removes the job's invoices, cash-bank receipts and audit trail.
    const [
      { useInventoryStore, flushInventorySnapshots },
      { useActivityLogStore, flushActivityLogWrites },
      { flushCashBankPersist },
    ] = await Promise.all([
      import("@/store/inventory-store"),
      import("@/store/activity-log-store"),
      import("@/store/cash-bank-store"),
    ]);
    // Let in-flight stock, audit and cash-bank writes land first so they can't undo the cleanup.
    await Promise.all([flushInventorySnapshots(), flushActivityLogWrites(), flushCashBankPersist()]);
    await deleteCollectionDocument("jobCards", id);
    set((state) => ({
      jobCards: state.jobCards.filter((jc) => jc.id !== id),
    }));
    const removedIds = new Set([id]);
    const removedInvoices = useInvoiceStore.getState().invoices.filter((inv) => inv.jobCardId === id);
    useInvoiceStore.setState((state) => {
      for (const inv of state.invoices) {
        if (inv.jobCardId === id) removedIds.add(inv.id);
      }
      return { invoices: state.invoices.filter((inv) => inv.jobCardId !== id) };
    });
    // Daybook reads invoice payments and cash-bank receipts, so drop both locally.
    const { useCashBankStore, cashBankReceiptBelongsToInvoices } = await import("@/store/cash-bank-store");
    useCashBankStore.setState((state) => ({
      transactions: state.transactions.filter((txn) => !cashBankReceiptBelongsToInvoices(txn, removedInvoices)),
    }));
    useActivityLogStore.setState((state) => ({
      logs: state.logs.filter((log) => !removedIds.has(log.entityId)),
    }));
    // Block inventory snapshots until the server's updated stock is loaded.
    useInventoryStore.setState((state) => ({
      hydratedCollections: {
        ...state.hydratedCollections,
        parts: false,
        stockMovements: false,
        branchStocks: false,
      },
    }));
    const { revalidateDomainResources, invalidateDomainResources } = await import("@/lib/domain-data-loader");
    invalidateDomainResources(["activityLogs", "walletTransactions", "dashboardStats"]);
    await revalidateDomainResources(["parts", "stockMovements", "branchStocks", "customers", "cashBank", "invoices"]);
  },

  getNextJobNumber: () => {
    const all = get().jobCards;
    const maxNum = all.reduce((max, jc) => {
      const match = jc.jobNumber.match(/JC-\d{4}-(\d+)/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);
    return `JC-2026-${String(maxNum + 1).padStart(4, "0")}`;
  },
}));
