"use client";

import { create } from "zustand";
import { putSingletonDocument } from "@/lib/collection-sync";
import { DEFAULT_BRAND_PRIMARY, normalizeHex } from "@/lib/brand-color";
import {
  DEFAULT_LOGIN_HERO_FEATURES,
  normalizeLoginHeroFeatures,
  type LoginHeroFeature,
} from "@/lib/login-hero-content";
import {
  CATEGORY_REMINDER_TYPES,
  parseReminderFrequency,
  type SchedulableReminderFrequency,
} from "@/lib/reminder-schedule";
import type { ReminderType } from "@/types";
import {
  normalizeRewardCategoryIncentivePercents,
  type RewardCategoryIncentivePercents,
} from "@/lib/reward-category-rates";

/** Keyed by Service Management category id (legacy ReminderType keys still accepted). */
export type ReminderCategoryFrequencies = Record<string, SchedulableReminderFrequency>;

export const DEFAULT_REMINDER_CATEGORY_FREQUENCIES: ReminderCategoryFrequencies = {
  GENERAL_SERVICE: "MONTHLY",
  OIL_CHANGE: "QUARTERLY",
  BRAKE_INSPECTION: "BIANNUAL",
  TIRE_ROTATION: "QUARTERLY",
  AC_SERVICE: "QUARTERLY",
  BATTERY_CHECK: "BIANNUAL",
  INSURANCE: "YEARLY",
  PUC: "BIANNUAL",
};

export type InvoiceSignatureType = "BLANK" | "CUSTOM" | "STYLIZED" | "NONE";

export interface SerializableAppSettings {
  gstRegistrationStatus: "REGISTERED" | "NOT_REGISTERED";
  businessName: string;
  legalEntity?: string;
  businessLogo: string;
  businessTagline: string;
  businessPhone: string;
  businessWhatsApp: string;
  businessEmail: string;
  businessAddress: string;
  businessWebsite: string;
  gstin: string;
  companyPan: string;
  bankName: string;
  bankBranch: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankUpi: string;
  /** Org-level name shown on the business identity card (not the logged-in user). */
  identityContactName: string;
  /** When true, the identity card is shown on the Business settings tab. */
  identityCardEnabled: boolean;
  referralRewardAmount: number;
  newCustomerDiscount: number;
  whatsappReminderEnabled: boolean;
  /** Days before due date when a reminder becomes DUE / eligible to send. */
  reminderLeadDays: number;
  /** Default cadence for pending-payment reminders. */
  reminderPaymentFrequency: SchedulableReminderFrequency;
  /** Default cadence per service category (high-end stays CUSTOM month lists). */
  reminderCategoryFrequencies: ReminderCategoryFrequencies;
  /** Staff reward / incentive % keyed by Service Management category id. */
  rewardCategoryIncentivePercents: RewardCategoryIncentivePercents;
  /** Fallback mechanic incentive % when a category has no rate. */
  defaultMechanicIncentivePercent: number;
  /** Fallback incentive % for high-end services without a category rate. */
  highEndIncentivePercent: number;
  /** Cap on incentive amount per job (₹). */
  incentiveCapPerJob: number;
  /** Company-wide accent (#RRGGBB). Drives --primary / sidebar active. */
  brandPrimary: string;
  /** Login page left-panel background image URL (optional). */
  loginBackgroundImage: string;
  /** Login hero copy (empty heading/description → product defaults at display time). */
  loginHeroHeading: string;
  loginHeroDescription: string;
  /**
   * Feature highlights on the login hero.
   * Empty array hides the block; bootstrap omit uses {@link DEFAULT_LOGIN_HERO_FEATURES}.
   */
  loginHeroFeatures: LoginHeroFeature[];
  /** Invoice signature display style: BLANK (box for stamp/signature), CUSTOM (uploaded image), STYLIZED (digital wave), NONE (no signature line). */
  invoiceSignatureType: InvoiceSignatureType;
  /** Custom signature image URL or data URI. */
  invoiceSignatureUrl: string;
  /** Designation title shown below signature on invoices (e.g. "Authorized Signatory"). */
  invoiceSignatoryTitle: string;
  /** Entity/person name shown below signature on invoices (defaults to business name). */
  invoiceSignatoryName: string;
}

export const DEFAULT_SERIALIZABLE_APP_SETTINGS: SerializableAppSettings = {
  gstRegistrationStatus: "REGISTERED",
  // Identity, tax and bank fields start blank; they come from the workshop's saved settings.
  businessName: "",
  legalEntity: "",
  businessLogo: "",
  businessTagline: "",
  businessPhone: "",
  businessWhatsApp: "",
  businessEmail: "",
  businessAddress: "",
  businessWebsite: "",
  gstin: "",
  companyPan: "",
  bankName: "",
  bankBranch: "",
  bankAccountNumber: "",
  bankIfsc: "",
  bankUpi: "",
  identityContactName: "",
  identityCardEnabled: false,
  referralRewardAmount: 500,
  newCustomerDiscount: 200,
  whatsappReminderEnabled: true,
  reminderLeadDays: 7,
  reminderPaymentFrequency: "MONTHLY",
  reminderCategoryFrequencies: { ...DEFAULT_REMINDER_CATEGORY_FREQUENCIES },
  rewardCategoryIncentivePercents: {},
  defaultMechanicIncentivePercent: 0,
  highEndIncentivePercent: 0,
  incentiveCapPerJob: 5000,
  brandPrimary: DEFAULT_BRAND_PRIMARY,
  loginBackgroundImage: "",
  loginHeroHeading: "",
  loginHeroDescription: "",
  loginHeroFeatures: [...DEFAULT_LOGIN_HERO_FEATURES],
  invoiceSignatureType: "BLANK",
  invoiceSignatureUrl: "",
  invoiceSignatoryTitle: "Authorized Signatory",
  invoiceSignatoryName: "",
};

function normalizeCategoryFrequencies(raw: unknown): ReminderCategoryFrequencies {
  const base: ReminderCategoryFrequencies = { ...DEFAULT_REMINDER_CATEGORY_FREQUENCIES };
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;
  for (const [key, v] of Object.entries(o)) {
    if (typeof v === "string" && key.trim()) {
      base[key] = parseReminderFrequency(v, base[key] ?? "MONTHLY");
    }
  }
  return base;
}

function sliceSerializable(s: SerializableAppSettings): SerializableAppSettings {
  return {
    gstRegistrationStatus: s.gstRegistrationStatus,
    businessName: s.businessName,
    legalEntity: s.legalEntity ?? "",
    businessLogo: s.businessLogo,
    businessTagline: s.businessTagline,
    businessPhone: s.businessPhone,
    businessWhatsApp: s.businessWhatsApp,
    businessEmail: s.businessEmail,
    businessAddress: s.businessAddress,
    businessWebsite: s.businessWebsite,
    gstin: s.gstin,
    companyPan: s.companyPan,
    bankName: s.bankName,
    bankBranch: s.bankBranch,
    bankAccountNumber: s.bankAccountNumber,
    bankIfsc: s.bankIfsc,
    bankUpi: s.bankUpi,
    identityContactName: s.identityContactName,
    identityCardEnabled: s.identityCardEnabled,
    referralRewardAmount: s.referralRewardAmount,
    newCustomerDiscount: s.newCustomerDiscount,
    whatsappReminderEnabled: s.whatsappReminderEnabled,
    reminderLeadDays: s.reminderLeadDays,
    reminderPaymentFrequency: s.reminderPaymentFrequency,
    reminderCategoryFrequencies: { ...s.reminderCategoryFrequencies },
    rewardCategoryIncentivePercents: { ...s.rewardCategoryIncentivePercents },
    defaultMechanicIncentivePercent: s.defaultMechanicIncentivePercent,
    highEndIncentivePercent: s.highEndIncentivePercent,
    incentiveCapPerJob: s.incentiveCapPerJob,
    brandPrimary: s.brandPrimary,
    loginBackgroundImage: s.loginBackgroundImage,
    loginHeroHeading: s.loginHeroHeading,
    loginHeroDescription: s.loginHeroDescription,
    loginHeroFeatures: s.loginHeroFeatures.slice(0, 3),
    invoiceSignatureType: s.invoiceSignatureType,
    invoiceSignatureUrl: s.invoiceSignatureUrl,
    invoiceSignatoryTitle: s.invoiceSignatoryTitle,
    invoiceSignatoryName: s.invoiceSignatoryName,
  };
}

/** Merge API payload into serializable defaults (ignores unknown keys). */
export function mergeAppSettingsPayload(raw: unknown): Partial<SerializableAppSettings> {
  if (!raw || typeof raw !== "object") return {};
  const o = raw as Record<string, unknown>;
  const next: Partial<SerializableAppSettings> = {};
  const str = (k: keyof SerializableAppSettings) =>
    typeof o[k] === "string" ? (o[k] as string) : undefined;
  const num = (k: keyof SerializableAppSettings) =>
    typeof o[k] === "number" && Number.isFinite(o[k] as number)
      ? (o[k] as number)
      : undefined;
  const bool = (k: keyof SerializableAppSettings) =>
    typeof o[k] === "boolean" ? (o[k] as boolean) : undefined;

  const assignStr = (...keys: (keyof SerializableAppSettings)[]) => {
    for (const k of keys) {
      const v = str(k);
      if (v !== undefined) next[k] = v as never;
    }
  };
  assignStr(
    "gstRegistrationStatus",
    "businessName",
    "legalEntity",
    "businessLogo",
    "businessTagline",
    "businessPhone",
    "businessWhatsApp",
    "businessEmail",
    "businessAddress",
    "businessWebsite",
    "gstin",
    "companyPan",
    "bankName",
    "bankBranch",
    "bankAccountNumber",
    "bankIfsc",
    "bankUpi",
    "identityContactName",
    "loginHeroHeading",
    "loginHeroDescription",
    "invoiceSignatureUrl",
    "invoiceSignatoryTitle",
    "invoiceSignatoryName"
  );
  if (!next.legalEntity && typeof o.legalName === "string") {
    next.legalEntity = o.legalName;
  }
  if (
    o.invoiceSignatureType === "BLANK" ||
    o.invoiceSignatureType === "CUSTOM" ||
    o.invoiceSignatureType === "STYLIZED" ||
    o.invoiceSignatureType === "NONE"
  ) {
    next.invoiceSignatureType = o.invoiceSignatureType;
  }
  if (o.gstRegistrationStatus === "REGISTERED" || o.gstRegistrationStatus === "NOT_REGISTERED") {
    next.gstRegistrationStatus = o.gstRegistrationStatus;
  }
  const rr = num("referralRewardAmount");
  if (rr !== undefined) next.referralRewardAmount = rr;
  const nd = num("newCustomerDiscount");
  if (nd !== undefined) next.newCustomerDiscount = nd;
  const wa = bool("whatsappReminderEnabled");
  if (wa !== undefined) next.whatsappReminderEnabled = wa;
  const ice = bool("identityCardEnabled");
  if (ice !== undefined) next.identityCardEnabled = ice;
  const lead = num("reminderLeadDays");
  if (lead !== undefined) next.reminderLeadDays = Math.max(0, Math.floor(lead));
  if (typeof o.reminderPaymentFrequency === "string") {
    next.reminderPaymentFrequency = parseReminderFrequency(o.reminderPaymentFrequency, "MONTHLY");
  }
  if ("reminderCategoryFrequencies" in o) {
    next.reminderCategoryFrequencies = normalizeCategoryFrequencies(o.reminderCategoryFrequencies);
  }
  if ("rewardCategoryIncentivePercents" in o) {
    next.rewardCategoryIncentivePercents = normalizeRewardCategoryIncentivePercents(
      o.rewardCategoryIncentivePercents
    );
  }
  const dmi = num("defaultMechanicIncentivePercent");
  if (dmi !== undefined) next.defaultMechanicIncentivePercent = Math.min(100, Math.max(0, dmi));
  const hei = num("highEndIncentivePercent");
  if (hei !== undefined) next.highEndIncentivePercent = Math.min(100, Math.max(0, hei));
  const cap = num("incentiveCapPerJob");
  if (cap !== undefined) next.incentiveCapPerJob = Math.max(0, cap);
  const brandRaw = str("brandPrimary");
  if (brandRaw !== undefined) {
    next.brandPrimary = normalizeHex(brandRaw) ?? DEFAULT_BRAND_PRIMARY;
  }
  const loginBg = str("loginBackgroundImage");
  if (loginBg !== undefined) next.loginBackgroundImage = loginBg;
  if ("loginHeroFeatures" in o) {
    if (o.loginHeroFeatures === null || o.loginHeroFeatures === undefined) {
      /* leave unset so store defaults apply */
    } else {
      next.loginHeroFeatures = normalizeLoginHeroFeatures(o.loginHeroFeatures);
    }
  }
  return next;
}

interface SettingsState extends SerializableAppSettings {
  setBusinessProfile: (
    profile: Partial<
      Pick<
        SerializableAppSettings,
        | "gstRegistrationStatus"
        | "businessName"
        | "legalEntity"
        | "businessLogo"
        | "businessTagline"
        | "businessPhone"
        | "businessWhatsApp"
        | "businessEmail"
        | "businessAddress"
        | "businessWebsite"
        | "gstin"
        | "companyPan"
        | "bankName"
        | "bankBranch"
        | "bankAccountNumber"
        | "bankIfsc"
        | "bankUpi"
        | "identityContactName"
        | "identityCardEnabled"
        | "loginBackgroundImage"
        | "loginHeroHeading"
        | "loginHeroDescription"
        | "loginHeroFeatures"
      >
    >
  ) => void;
  /** Like setBusinessProfile, but saves right away and rejects if the server refuses. */
  saveBusinessProfile: (
    profile: Parameters<SettingsState["setBusinessProfile"]>[0]
  ) => Promise<void>;
  setReferralRewardAmount: (amount: number) => void;
  setNewCustomerDiscount: (amount: number) => void;
  setWhatsappReminderEnabled: (enabled: boolean) => void;
  setReminderLeadDays: (days: number) => void;
  setReminderPaymentFrequency: (frequency: SchedulableReminderFrequency) => void;
  setReminderCategoryFrequency: (
    categoryId: string,
    frequency: SchedulableReminderFrequency
  ) => void;
  setReminderCategoryFrequencies: (map: ReminderCategoryFrequencies) => void;
  setRewardCategoryIncentivePercent: (categoryId: string, percent: number) => void;
  setDefaultMechanicIncentivePercent: (percent: number) => void;
  setHighEndIncentivePercent: (percent: number) => void;
  setIncentiveCapPerJob: (amount: number) => void;
  setBrandPrimary: (hex: string) => boolean;
  /** Live preview while editing brand color in settings (not persisted). */
  brandPrimaryPreview: string | null;
  setBrandPrimaryPreview: (hex: string | null) => void;
  setInvoiceSettings: (
    settings: Partial<
      Pick<
        SerializableAppSettings,
        | "invoiceSignatureType"
        | "invoiceSignatureUrl"
        | "invoiceSignatoryTitle"
        | "invoiceSignatoryName"
      >
    >
  ) => void;
  patchFromBootstrap: (patch: Partial<SerializableAppSettings>) => void;
}

let settingsSyncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleAppSettingsSync(get: () => SettingsState): void {
  if (settingsSyncTimer) clearTimeout(settingsSyncTimer);
  settingsSyncTimer = setTimeout(() => {
    settingsSyncTimer = null;
    const s = get();
    void putSingletonDocument("appSettings", sliceSerializable(s)).catch((err) => {
      if (process.env.NODE_ENV !== "production") console.warn(err);
    });
  }, 450);
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SERIALIZABLE_APP_SETTINGS,
  brandPrimaryPreview: null,

  patchFromBootstrap: (patch) => set((state) => ({ ...state, ...patch })),

  setBusinessProfile: (profile) => {
    set((state) => ({ ...state, ...profile }));
    scheduleAppSettingsSync(get);
  },

  saveBusinessProfile: async (profile) => {
    set((state) => ({ ...state, ...profile }));
    if (settingsSyncTimer) {
      clearTimeout(settingsSyncTimer);
      settingsSyncTimer = null;
    }
    await putSingletonDocument("appSettings", sliceSerializable(get()));
  },

  setInvoiceSettings: (settings) => {
    set((state) => ({ ...state, ...settings }));
    scheduleAppSettingsSync(get);
  },

  setReferralRewardAmount: (referralRewardAmount) => {
    set({ referralRewardAmount });
    scheduleAppSettingsSync(get);
  },

  setNewCustomerDiscount: (newCustomerDiscount) => {
    set({ newCustomerDiscount });
    scheduleAppSettingsSync(get);
  },

  setWhatsappReminderEnabled: (whatsappReminderEnabled) => {
    set({ whatsappReminderEnabled });
    scheduleAppSettingsSync(get);
  },

  setReminderLeadDays: (days) => {
    set({ reminderLeadDays: Math.max(0, Math.floor(days)) });
    scheduleAppSettingsSync(get);
  },

  setReminderPaymentFrequency: (reminderPaymentFrequency) => {
    set({ reminderPaymentFrequency });
    scheduleAppSettingsSync(get);
  },

  setReminderCategoryFrequency: (categoryId, frequency) => {
    const id = categoryId.trim();
    if (!id) return;
    set((state) => ({
      reminderCategoryFrequencies: {
        ...state.reminderCategoryFrequencies,
        [id]: frequency,
      },
    }));
    scheduleAppSettingsSync(get);
  },

  setReminderCategoryFrequencies: (reminderCategoryFrequencies) => {
    set({
      reminderCategoryFrequencies: normalizeCategoryFrequencies(reminderCategoryFrequencies),
    });
    scheduleAppSettingsSync(get);
  },

  setRewardCategoryIncentivePercent: (categoryId, percent) => {
    const id = categoryId.trim();
    if (!id) return;
    const n = Math.min(100, Math.max(0, Math.round(Number(percent) * 100) / 100));
    if (!Number.isFinite(n)) return;
    set((state) => ({
      rewardCategoryIncentivePercents: {
        ...state.rewardCategoryIncentivePercents,
        [id]: n,
      },
    }));
    scheduleAppSettingsSync(get);
  },

  setDefaultMechanicIncentivePercent: (percent) => {
    const n = Math.min(100, Math.max(0, Math.round(Number(percent) * 100) / 100));
    if (!Number.isFinite(n)) return;
    set({ defaultMechanicIncentivePercent: n });
    scheduleAppSettingsSync(get);
  },

  setHighEndIncentivePercent: (percent) => {
    const n = Math.min(100, Math.max(0, Math.round(Number(percent) * 100) / 100));
    if (!Number.isFinite(n)) return;
    set({ highEndIncentivePercent: n });
    scheduleAppSettingsSync(get);
  },

  setIncentiveCapPerJob: (amount) => {
    const n = Math.max(0, Math.round(Number(amount) * 100) / 100);
    if (!Number.isFinite(n)) return;
    set({ incentiveCapPerJob: n });
    scheduleAppSettingsSync(get);
  },

  setBrandPrimary: (hex) => {
    const normalized = normalizeHex(hex);
    if (!normalized) return false;
    set({ brandPrimary: normalized, brandPrimaryPreview: null });
    scheduleAppSettingsSync(get);
    return true;
  },

  setBrandPrimaryPreview: (hex) => {
    if (hex === null) {
      set({ brandPrimaryPreview: null });
      return;
    }
    const normalized = normalizeHex(hex);
    if (!normalized) return;
    set({ brandPrimaryPreview: normalized });
  },
}));

/** Resolve frequency for a service category from settings (with defaults). */
export function getCategoryReminderFrequency(
  settings: Pick<SerializableAppSettings, "reminderCategoryFrequencies">,
  categoryIdOrType: string
): SchedulableReminderFrequency {
  const key = categoryIdOrType.trim();
  if (!key) return "MONTHLY";
  return (
    settings.reminderCategoryFrequencies[key] ??
    DEFAULT_REMINDER_CATEGORY_FREQUENCIES[key] ??
    "MONTHLY"
  );
}
