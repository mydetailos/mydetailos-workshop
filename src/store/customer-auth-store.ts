"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CustomerUser } from "@/types";
import { buildApiUrl } from "@/lib/api-base";

export type CustomerAuthSessionPayload = {
  accessToken: string;
  user: CustomerUser;
};

interface CustomerAuthState {
  user: CustomerUser | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  organizationSlug: string | null;
  organizationName: string | null;

  /** Login with phone and password (tenant-scoped via organizationSlug or auto-resolved). */
  login: (
    phone: string,
    password: string,
    organizationSlug?: string | null
  ) => Promise<{ ok: true; organizationSlug?: string } | { ok: false; message: string }>;

  /**
   * Send a login code: a mobile number gets it on WhatsApp, an email address by email
   * (tenant-scoped via organizationSlug or auto-resolved).
   */
  sendOtp: (
    contact: string,
    organizationSlug?: string | null,
    organizationId?: string | null
  ) => Promise<
    | { ok: true; delivery?: string; hint?: string; organizationSlug?: string; organizationName?: string }
    | { ok: true; multipleWorkshops: true; workshops: { id: string; name: string; slug: string | null }[] }
    | { ok: false; message: string }
  >;

  /** Login with the mobile number or email the code was sent to, plus the OTP. */
  loginWithOtp: (
    contact: string,
    otp: string,
    organizationSlug?: string | null,
    organizationId?: string | null
  ) => Promise<{ ok: true; organizationSlug?: string } | { ok: false; message: string }>;
  
  /** Verify and apply JWT session */
  applyAuthPayload: (data: CustomerAuthSessionPayload) => void;
  
  /** Check if session is still valid */
  ensureValidSession: () => Promise<void>;
  
  /** Logout and clear session */
  logout: () => void;
}

type OtpContactPayload =
  | { ok: true; byEmail: boolean; fields: Record<string, string> }
  | { ok: false; message: string };

function otpContactPayload(contact: string): OtpContactPayload {
  const trimmed = contact.trim();
  if (trimmed.includes("@")) {
    return { ok: true, byEmail: true, fields: { email: trimmed.toLowerCase() } };
  }
  const digits = trimmed.replace(/\D/g, "");
  return digits.length === 10
    ? { ok: true, byEmail: false, fields: { phone: digits } }
    : { ok: false, message: "Enter a valid 10-digit mobile number" };
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      organizationSlug: null,
      organizationName: null,

      applyAuthPayload: (data) => {
        set({
          accessToken: data.accessToken,
          user: data.user,
          isAuthenticated: true,
          organizationSlug: (data as any).organizationSlug ?? get().organizationSlug,
          organizationName: (data as any).organizationName ?? get().organizationName,
        });
      },

      login: async (phone: string, password: string, organizationSlug?: string | null) => {
        const digits = phone.replace(/\D/g, "");
        if (digits.length !== 10) {
          return { ok: false, message: "Enter a valid 10-digit mobile number" };
        }
        if (!password) {
          return { ok: false, message: "Enter your password" };
        }
        const slug = typeof organizationSlug === "string" ? organizationSlug.trim() : "";
        const payload: Record<string, string> = { phone: digits, password };
        if (slug) payload.organizationSlug = slug;

        try {
          const res = await fetch(buildApiUrl("/api/auth/customer/login"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const body = (await res.json()) as {
            data?: {
              accessToken: string;
              user: Omit<CustomerUser, "role" | "customerId">;
              organizationSlug?: string;
              organizationName?: string;
            } | null;
            error?: { message?: string } | null;
          };

          if (!res.ok || body.error || !body.data) {
            return {
              ok: false,
              message: body.error?.message ?? "Invalid phone or password",
            };
          }

          const { accessToken, user: apiUser } = body.data;
          const user: CustomerUser = {
            ...apiUser,
            customerId: apiUser.id,
            role: "CUSTOMER",
          };
          set({
            accessToken,
            user,
            isAuthenticated: true,
            organizationSlug: body.data.organizationSlug ?? (slug || null),
            organizationName: body.data.organizationName ?? null,
          });

          return { ok: true, organizationSlug: body.data.organizationSlug };
        } catch {
          return {
            ok: false,
            message: "Network error — is the API running?",
          };
        }
      },

      sendOtp: async (contact: string, organizationSlug?: string | null, organizationId?: string | null) => {
        const contactPayload = otpContactPayload(contact);
        if (!contactPayload.ok) return contactPayload;
        const slug = typeof organizationSlug === "string" ? organizationSlug.trim() : "";
        const orgId = typeof organizationId === "string" ? organizationId.trim() : "";
        const payload: Record<string, string> = {
          ...contactPayload.fields,
          ...(contactPayload.byEmail ? { channel: "email" } : {}),
        };
        if (slug) payload.organizationSlug = slug;
        if (orgId) payload.organizationId = orgId;

        try {
          const res = await fetch(buildApiUrl("/api/auth/customer/otp/send"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const body = (await res.json()) as {
            data?: {
              ok?: boolean;
              delivery?: string;
              hint?: string;
              organizationSlug?: string;
              organizationName?: string;
              multipleWorkshops?: boolean;
              workshops?: { id: string; name: string; slug: string | null }[];
            } | null;
            error?: { message?: string } | null;
          };

          if (!res.ok || body.error || !body.data) {
            return {
              ok: false,
              message: body.error?.message ?? "Unable to send OTP. Please try again.",
            };
          }

          if (body.data.multipleWorkshops) {
            return { ok: true, multipleWorkshops: true, workshops: body.data.workshops ?? [] };
          }

          return {
            ok: true,
            delivery: body.data.delivery,
            hint: body.data.hint,
            organizationSlug: body.data.organizationSlug,
            organizationName: body.data.organizationName,
          };
        } catch {
          return {
            ok: false,
            message: "Network error — is the API running?",
          };
        }
      },

      loginWithOtp: async (
        contact: string,
        otp: string,
        organizationSlug?: string | null,
        organizationId?: string | null
      ) => {
        const contactPayload = otpContactPayload(contact);
        if (!contactPayload.ok) return contactPayload;
        const otpDigits = otp.replace(/\D/g, "");
        if (otpDigits.length !== 6 && otpDigits.length !== 4) {
          return { ok: false, message: "Enter a valid verification code" };
        }
        const slug = typeof organizationSlug === "string" ? organizationSlug.trim() : "";
        const orgId = typeof organizationId === "string" ? organizationId.trim() : "";
        const payload: Record<string, string> = { ...contactPayload.fields, otp: otpDigits };
        if (slug) payload.organizationSlug = slug;
        if (orgId) payload.organizationId = orgId;

        try {
          const res = await fetch(buildApiUrl("/api/auth/customer/login"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          const body = (await res.json()) as {
            data?: {
              accessToken: string;
              user: Omit<CustomerUser, "role" | "customerId">;
              organizationSlug?: string;
              organizationName?: string;
            } | null;
            error?: { message?: string } | null;
          };

          if (!res.ok || body.error || !body.data) {
            return {
              ok: false,
              message: body.error?.message ?? "Invalid or expired verification code",
            };
          }

          const { accessToken, user: apiUser } = body.data;
          const user: CustomerUser = {
            ...apiUser,
            customerId: apiUser.id,
            role: "CUSTOMER",
          };
          set({
            accessToken,
            user,
            isAuthenticated: true,
            organizationSlug: body.data.organizationSlug ?? (slug || null),
            organizationName: body.data.organizationName ?? null,
          });

          return { ok: true, organizationSlug: body.data.organizationSlug };
        } catch {
          return {
            ok: false,
            message: "Network error — is the API running?",
          };
        }
      },

      ensureValidSession: async () => {
        const token = get().accessToken;
        if (!token) return;

        try {
          const res = await fetch(buildApiUrl("/api/auth/customer/me"), {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });

          const body = (await res.json()) as {
            data?: { user: Omit<CustomerUser, "role" | "customerId"> } | null;
            error?: { message?: string } | null;
          };

          if (!res.ok || body.error || !body.data) {
            // Only logout on 401 Unauthorized — not on 404/500 (endpoint may not be implemented yet)
            if (res.status === 401) {
              get().logout();
            }
            return;
          }

          const apiUser = body.data.user;
          const user: CustomerUser = {
            ...apiUser,
            customerId: apiUser.id,
            role: "CUSTOMER",
          };
          set({
            user,
            isAuthenticated: true,
          });
        } catch {
          // Network error — don't logout, user may just be offline
        }
      },

      logout: () => {
        // Fire logout API (stateless - don't await, just best-effort)
        const token = get().accessToken;
        if (token) {
          void fetch(buildApiUrl("/api/auth/customer/logout"), {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
          organizationSlug: null,
          organizationName: null,
        });
      },
    }),
    {
      name: "customer-auth",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
