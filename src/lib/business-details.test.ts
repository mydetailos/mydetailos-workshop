import { describe, expect, it } from "vitest";
import {
  normalizeBusinessDetails,
  validateBusinessDetails,
  type BusinessDetails,
} from "./business-details";

const complete: BusinessDetails = {
  businessName: "Aashna Workshop",
  legalEntity: "Aashna Auto Care Pvt Ltd",
  identityContactName: "Aashna",
  businessPhone: "+917747081268",
  businessEmail: "aashnakhattri@gmail.com",
  businessAddress: "12 MG Road, Pune",
  gstRegistrationStatus: "NOT_REGISTERED",
  gstin: "",
};

describe("validateBusinessDetails", () => {
  it("accepts complete details for a business without GST", () => {
    expect(validateBusinessDetails(complete)).toEqual({});
  });

  it("requires every field", () => {
    const errors = validateBusinessDetails({
      ...complete,
      businessName: " ",
      legalEntity: "",
      identityContactName: "",
      businessPhone: "",
      businessEmail: "",
      businessAddress: "",
    });
    expect(Object.keys(errors).sort()).toEqual(
      [
        "businessAddress",
        "businessEmail",
        "businessName",
        "businessPhone",
        "identityContactName",
        "legalEntity",
      ].sort()
    );
  });

  it("accepts a 10-digit number with or without +91 and rejects short ones", () => {
    expect(validateBusinessDetails({ ...complete, businessPhone: "7747081268" })).toEqual({});
    expect(validateBusinessDetails({ ...complete, businessPhone: "077470 81268" })).toEqual({});
    expect(validateBusinessDetails({ ...complete, businessPhone: "77470812" }).businessPhone).toBeTruthy();
  });

  it("rejects a malformed email", () => {
    expect(validateBusinessDetails({ ...complete, businessEmail: "aashna@" }).businessEmail).toBeTruthy();
  });

  it("needs a valid GSTIN only when GST registered", () => {
    const registered = { ...complete, gstRegistrationStatus: "REGISTERED" as const };
    expect(validateBusinessDetails(registered).gstin).toBeTruthy();
    expect(validateBusinessDetails({ ...registered, gstin: "27ABCDE1234F1Z" }).gstin).toBeTruthy();
    expect(validateBusinessDetails({ ...registered, gstin: "27abcde1234f1z5" })).toEqual({});
    expect(validateBusinessDetails({ ...complete, gstin: "junk" })).toEqual({});
  });
});

describe("normalizeBusinessDetails", () => {
  it("trims fields, lowercases the email and uppercases the GSTIN", () => {
    const out = normalizeBusinessDetails({
      ...complete,
      businessName: "  Aashna Workshop ",
      businessEmail: " Aashna@Gmail.com ",
      gstin: " 27abcde1234f1z5 ",
    });
    expect(out.businessName).toBe("Aashna Workshop");
    expect(out.businessEmail).toBe("aashna@gmail.com");
    expect(out.gstin).toBe("27ABCDE1234F1Z5");
  });
});
