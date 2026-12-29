export type BusinessDetails = {
  businessName: string;
  legalEntity: string;
  identityContactName: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  gstRegistrationStatus: "REGISTERED" | "NOT_REGISTERED";
  gstin: string;
};

export type BusinessDetailsErrors = Partial<Record<keyof BusinessDetails, string>>;

const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Ten-digit Indian mobile number, accepting a leading +91 / 91 / 0. */
function nationalPhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function normalizeBusinessDetails(details: BusinessDetails): BusinessDetails {
  return {
    businessName: details.businessName.trim(),
    legalEntity: details.legalEntity.trim(),
    identityContactName: details.identityContactName.trim(),
    businessPhone: details.businessPhone.trim(),
    businessEmail: details.businessEmail.trim().toLowerCase(),
    businessAddress: details.businessAddress.trim(),
    gstRegistrationStatus: details.gstRegistrationStatus,
    gstin: details.gstin.trim().toUpperCase(),
  };
}

export function validateBusinessDetails(details: BusinessDetails): BusinessDetailsErrors {
  const d = normalizeBusinessDetails(details);
  const errors: BusinessDetailsErrors = {};
  if (!d.businessName) errors.businessName = "Enter your brand or company name.";
  if (!d.legalEntity) errors.legalEntity = "Enter the registered business name.";
  if (!d.identityContactName) errors.identityContactName = "Enter a contact name.";
  if (!d.businessPhone) errors.businessPhone = "Enter a phone number.";
  else if (nationalPhoneDigits(d.businessPhone).length !== 10) {
    errors.businessPhone = "Enter a valid 10-digit mobile number.";
  }
  if (!d.businessEmail) errors.businessEmail = "Enter an email address.";
  else if (!EMAIL_PATTERN.test(d.businessEmail)) errors.businessEmail = "Enter a valid email address.";
  if (!d.businessAddress) errors.businessAddress = "Enter your business address.";
  if (d.gstRegistrationStatus === "REGISTERED") {
    if (!d.gstin) errors.gstin = "Enter your GSTIN, or choose GST Not Registered.";
    else if (!GSTIN_PATTERN.test(d.gstin)) errors.gstin = "Enter a valid 15-character GSTIN.";
  }
  return errors;
}
