"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, FileText, Loader2, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  dialogMobileSheetContentClasses,
  dialogMobileSheetHeaderClasses,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, apiGet } from "@/lib/api-client";
import {
  normalizeBusinessDetails,
  validateBusinessDetails,
  type BusinessDetails,
  type BusinessDetailsErrors,
} from "@/lib/business-details";
import { cn } from "@/lib/utils";
import { mergeAppSettingsPayload, useSettingsStore } from "@/store/settings-store";

type BusinessDetailsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once the details are saved to the Business Profile. */
  onConfirmed: () => void;
};

const EMPTY_DETAILS: BusinessDetails = {
  businessName: "",
  legalEntity: "",
  identityContactName: "",
  businessPhone: "",
  businessEmail: "",
  businessAddress: "",
  gstRegistrationStatus: "NOT_REGISTERED",
  gstin: "",
};

/**
 * Settings are saved as one whole document, so the latest saved copy must be loaded
 * before saving, or fields this form doesn't show would be overwritten with defaults.
 */
async function loadSavedSettings(): Promise<void> {
  const data = await apiGet<{ items: unknown[] }>("/api/collections/appSettings?page=1&pageSize=500");
  const saved = Array.isArray(data.items) ? data.items[0] : null;
  const patch = mergeAppSettingsPayload(saved);
  if (Object.keys(patch).length > 0) {
    useSettingsStore.getState().patchFromBootstrap(patch);
  }
}

function isForbidden(err: unknown): boolean {
  return err instanceof ApiError && err.status === 403;
}

function detailsFromStore(): BusinessDetails {
  const s = useSettingsStore.getState();
  return {
    businessName: s.businessName ?? "",
    legalEntity: s.legalEntity ?? "",
    identityContactName: s.identityContactName ?? "",
    businessPhone: s.businessPhone ?? "",
    businessEmail: s.businessEmail ?? "",
    businessAddress: s.businessAddress ?? "",
    gstRegistrationStatus: s.gstRegistrationStatus,
    gstin: s.gstin ?? "",
  };
}

function Field({
  id,
  label,
  icon,
  error,
  children,
}: {
  id: string;
  label: string;
  icon?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="flex items-center gap-1.5">
        {icon}
        {label}
        <span className="text-destructive">*</span>
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function BusinessDetailsDialog({ open, onOpenChange, onConfirmed }: BusinessDetailsDialogProps) {
  const saveBusinessProfile = useSettingsStore((s) => s.saveBusinessProfile);
  const [details, setDetails] = useState<BusinessDetails>(EMPTY_DETAILS);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error" | "forbidden">("loading");
  const [errors, setErrors] = useState<BusinessDetailsErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      await loadSavedSettings();
      setDetails(detailsFromStore());
      setLoadState("ready");
    } catch (err) {
      setLoadState(isForbidden(err) ? "forbidden" : "error");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setShowErrors(false);
    void load();
  }, [open, load]);

  const update = <K extends keyof BusinessDetails>(key: K, value: BusinessDetails[K]) => {
    const next = { ...details, [key]: value };
    setDetails(next);
    if (showErrors) setErrors(validateBusinessDetails(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadState !== "ready" || saving) return;
    const found = validateBusinessDetails(details);
    setErrors(found);
    setShowErrors(true);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await saveBusinessProfile(normalizeBusinessDetails(details));
      toast.success("Business details saved");
      onConfirmed();
    } catch (err) {
      if (isForbidden(err)) setLoadState("forbidden");
      else toast.error("Could not save your business details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const notRegistered = details.gstRegistrationStatus === "NOT_REGISTERED";

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className={cn(dialogMobileSheetContentClasses, "sm:max-w-[600px]")}>
        <DialogHeader className={dialogMobileSheetHeaderClasses}>
          <DialogTitle>Confirm your business details</DialogTitle>
          <DialogDescription>
            Check these before you pay. They&apos;re saved to your Business Profile.
          </DialogDescription>
        </DialogHeader>

        {loadState === "loading" ? (
          <div className="flex items-center justify-center gap-2 px-6 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading your details…
          </div>
        ) : loadState === "forbidden" ? (
          <div className="space-y-3 px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              You don&apos;t have permission to edit business details. Ask an admin to update them in
              Settings.
            </p>
            <Button type="button" onClick={onConfirmed}>
              Continue to payment
            </Button>
          </div>
        ) : loadState === "error" ? (
          <div className="space-y-3 px-6 py-10 text-center">
            <p className="text-sm text-muted-foreground">We couldn&apos;t load your saved business details.</p>
            <Button type="button" variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto px-6 py-5">
              <Field id="bd-business-name" label="Brand / Company Name" error={errors.businessName}>
                <Input
                  id="bd-business-name"
                  value={details.businessName}
                  onChange={(e) => update("businessName", e.target.value)}
                  placeholder="e.g. Amar Auto Studio"
                />
              </Field>
              <Field
                id="bd-legal-entity"
                label="Legal Entity Name"
                icon={<Building2 className="size-3.5" />}
                error={errors.legalEntity}
              >
                <Input
                  id="bd-legal-entity"
                  value={details.legalEntity}
                  onChange={(e) => update("legalEntity", e.target.value)}
                  placeholder="Registered business name (as on GST certificate)"
                />
              </Field>
              <Field id="bd-contact-name" label="Contact name" error={errors.identityContactName}>
                <Input
                  id="bd-contact-name"
                  value={details.identityContactName}
                  onChange={(e) => update("identityContactName", e.target.value)}
                  placeholder="Person we can contact about billing"
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  id="bd-phone"
                  label="Phone"
                  icon={<Phone className="size-3.5" />}
                  error={errors.businessPhone}
                >
                  <Input
                    id="bd-phone"
                    type="tel"
                    inputMode="tel"
                    value={details.businessPhone}
                    onChange={(e) => update("businessPhone", e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </Field>
                <Field
                  id="bd-email"
                  label="Email"
                  icon={<Mail className="size-3.5" />}
                  error={errors.businessEmail}
                >
                  <Input
                    id="bd-email"
                    type="email"
                    value={details.businessEmail}
                    onChange={(e) => update("businessEmail", e.target.value)}
                    placeholder="billing@example.com"
                  />
                </Field>
              </div>
              <Field
                id="bd-address"
                label="Address"
                icon={<MapPin className="size-3.5" />}
                error={errors.businessAddress}
              >
                <Input
                  id="bd-address"
                  value={details.businessAddress}
                  onChange={(e) => update("businessAddress", e.target.value)}
                  placeholder="Street, city, state, PIN"
                />
              </Field>
              <Field id="bd-gst-status" label="GST Registration">
                <Select
                  value={details.gstRegistrationStatus}
                  onValueChange={(value) =>
                    update("gstRegistrationStatus", value as BusinessDetails["gstRegistrationStatus"])
                  }
                >
                  <SelectTrigger id="bd-gst-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="REGISTERED">GST Registered</SelectItem>
                    <SelectItem value="NOT_REGISTERED">GST Not Registered</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {notRegistered ? null : (
                <Field
                  id="bd-gstin"
                  label="GSTIN"
                  icon={<FileText className="size-3.5" />}
                  error={errors.gstin}
                >
                  <Input
                    id="bd-gstin"
                    value={details.gstin}
                    onChange={(e) => update("gstin", e.target.value)}
                    className="font-mono uppercase"
                    maxLength={15}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                  />
                </Field>
              )}
            </div>
            <DialogFooter className="gap-2 border-t border-border bg-muted/30 px-6 py-4 sm:justify-end">
              <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                Save &amp; continue to payment
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
