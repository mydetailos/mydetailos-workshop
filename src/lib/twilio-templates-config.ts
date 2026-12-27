/**
 * TWILIO WHATSAPP CONTENT API CONFIGURATION
 * 
 * Replace the empty strings below with the actual `HX...` template SIDs from your Twilio Console.
 * If you only have one template approved, you can map multiple app events to the same SID,
 * or leave the others empty (which will fall back to the old string-based message format).
 */

export const TWILIO_TEMPLATE_SIDS = {
  // Customer & Portal
  CUSTOMER_WELCOME: "HXbb23ba1d550c3c57e4d2d5339de7381d", // cust_welcome_utility_v2_w2 (approved UTILITY)
  CUSTOMER_OFFER: "HX3bf8b0fb0d7e2866c89a9e60bb8b3689", // customer_offer_coupon_v3_w2 (approved MARKETING)
  AUTH_VERIFICATION: "HX30675f5e22a62a0894e9ee80a397e81a", // mydetailos_auth_otp_v4 (WhatsApp authentication OTP)

  // Service & Reminders
  BOOKING_CONFIRMED: "HXb9cb59e5a900a7c96334dd0b30f4e363", // booking_confirmed_v2_w2 (UTILITY)
  MEMBERSHIP_WELCOME: "HX939598e8bb4358a49548086a910c28c6", // membership_welcome_v2_w2 (UTILITY)
  JOB_CARD_CREATED: "HXeec117449f995e0da65198daa6d3a5dc", // job_card_created_v3_w2 (approved UTILITY)
  JOB_CARD_READY: "HXdf88a99171a3694bf610418f8c69bc87", // job_card_ready_for_pickup_w2 (UTILITY)
  JOB_DELIVERED: "HXfd3b8ca435470fda76863b3be0fa1411", // job_delivered_confirmation_w2 (UTILITY)
  PICKUP_DROP_UPDATE: "HX9023aa61396bb4dc8d12dc6c57815a27", // pickup_drop_update_v2_w2 (UTILITY)
  SERVICE_REMINDER: "HXd8cf20fdcb5badd5e482954213afa78f", // service_reminder_exact_w2
  INSPECTION_REPORT: "HX594ee70c444ae11d6336984d31f975eb", // inspection_report_v2_w2

  // Invoices & Billing
  INVOICE_CREATED: "HXc70762db577c362cd9906bed9cd0e2cd", // invoice_created_collect_car_w2 (UTILITY)
  PAYMENT_RECEIVED: "HX384de84f8f0257afb11da238edaceb2a", // payment_received_invoice_link_w2 (UTILITY)
  PAYMENT_PENDING: "HX1d70033a4bd7e7856f5304c0ea5963b0", // payment_pending_exact_v2_w2

  // SaaS / Studio Owner
  OWNER_TRIAL_LOGIN: "HX3957704480d7df0f70f08e614c711d32", // owner_trial_started_utility_w2 (approved UTILITY)
  OWNER_TRIAL_EXPIRING_REMINDER: "HXd0df5af4e0e7d028854c1263109a2b0c", // trial_expiring_reminder_v1_w2 (UTILITY)
  OWNER_TRIAL_EXPIRED: "HXd66b1f003c93d1ba5fbc43ca3d2f1582", // trial_expired_v1_w2 (UTILITY)
  OWNER_SUBSCRIPTION_EXPIRING_REMINDER: "HX3f2e09e3bfe683bc28d593f63938a0f0", // sub_expiring_reminder_v1_w2 (UTILITY)
  OWNER_SUBSCRIPTION_EXPIRED: "HXe813bf5bf78b5c2fc036944e684952d9", // subscription_expired_v1_w2 (UTILITY)
  OWNER_PLAN_ACTIVATED: "HXb7f4697f6615fd3f2b6fe556797297d0", // owner_plan_activated_bill_view_w2
  OWNER_PAYMENT_LINK: "HX03c22da750f6878163a978aea80ddc58", // owner_payment_link_exact_w2
};

/**
 * Job Card Created (job_card_created_v3_w2: HXeec117449f995e0da65198daa6d3a5dc)
 * Template:
 * "Hi {{1}}! 👋
 *  Your job card has been created at {{2}}. 🚗
 * 
 *  📋 Job: {{3}}
 *  🟢 Status: Received
 *  🚗 Vehicle: {{4}}
 *  🔧 Services: {{5}}
 * 
 *  Track your live status online:
 *  🔗 {{6}}
 * 
 *  Thank you,
 *  {{2}} team."
 */
export function buildJobCardCreatedVariables(opts: {
  customerName: string;
  businessName: string;
  jobNumber: string;
  vehicleStr: string;
  services: string;
  portalUrl: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.jobNumber,
    "4": opts.vehicleStr,
    "5": opts.services,
    "6": opts.portalUrl,
  };
}

/**
 * Job Card Ready for Pickup (job_card_ready_for_pickup_w2: HXdf88a99171a3694bf610418f8c69bc87)
 * Template:
 * "Hi {{1}}! 🎉
 *  Your vehicle is ready for pickup from {{2}}. 🚗✨
 * 
 *  📋 Job: {{3}}
 *  🟢 Status: Ready for Pickup
 *  🚗 Vehicle: {{4}}
 *  🔧 Services Completed: {{5}}
 * 
 *  Track your vehicle status & invoice online:
 *  🔗 {{6}}
 * 
 *  Please collect your vehicle at your convenience.
 * 
 *  Thank you,
 *  {{2}} team."
 */
export function buildJobReadyForPickupVariables(opts: {
  customerName: string;
  businessName: string;
  jobNumber: string;
  vehicleStr: string;
  services: string;
  portalUrl: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.jobNumber,
    "4": opts.vehicleStr,
    "5": opts.services,
    "6": opts.portalUrl,
  };
}

/**
 * Invoice Created / Collect Car (invoice_created_collect_car_w2: HXc70762db577c362cd9906bed9cd0e2cd)
 * Template:
 * "Hi {{1}}! 🧾
 *  Your invoice has been generated for your vehicle at {{2}}.
 * 
 *  📋 Invoice: {{3}}
 *  🚗 Vehicle: {{4}}
 *  💰 Total Amount: {{5}}
 *  💳 Balance Due: {{6}}
 * 
 *  View your invoice and payment details:
 *  🔗 {{7}}
 * 
 *  Your car is ready. Please collect your vehicle at your convenience.
 * 
 *  Thank you,
 *  {{2}} team."
 */
export function buildInvoiceCreatedVariables(opts: {
  customerName: string;
  businessName: string;
  invoiceNumber: string;
  vehicleStr: string;
  totalAmount: string;
  balanceDue: string;
  portalUrl: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.invoiceNumber,
    "4": opts.vehicleStr,
    "5": opts.totalAmount,
    "6": opts.balanceDue,
    "7": opts.portalUrl,
  };
}

/**
 * Payment Received (payment_received_invoice_link_w2: HX384de84f8f0257afb11da238edaceb2a)
 * Template:
 * "Hi {{1}}! ✅
 *  We have received your payment for {{2}}.
 * 
 *  📋 Invoice: {{3}}
 *  🚗 Vehicle: {{4}}
 *  💰 Amount Paid: {{5}} ({{6}})
 *  💳 Remaining Balance: {{7}}
 * 
 *  View your paid invoice and receipt online:
 *  🔗 {{8}}
 * 
 *  Thank you for your payment!
 * 
 *  Best regards,
 *  {{2}} team."
 */
export function buildPaymentReceivedVariables(opts: {
  customerName: string;
  businessName: string;
  invoiceNumber: string;
  vehicleStr: string;
  amountPaid: string;
  method: string;
  remainingBalance: string;
  portalUrl: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.invoiceNumber,
    "4": opts.vehicleStr,
    "5": opts.amountPaid,
    "6": opts.method,
    "7": opts.remainingBalance,
    "8": opts.portalUrl,
  };
}

/**
 * Job Delivered (job_delivered_confirmation_w2: HXfd3b8ca435470fda76863b3be0fa1411)
 * Template:
 * "Hi {{1}}! 🎉
 *  Your vehicle {{3}} has been successfully delivered from {{2}}.
 * 
 *  📋 Job: {{4}}
 *  🟢 Status: Delivered
 * 
 *  Track your service history and invoices anytime:
 *  🔗 {{5}}
 * 
 *  Thank you for choosing {{2}}. We look forward to serving you again!
 * 
 *  Best regards,
 *  {{2}} team."
 */
export function buildJobDeliveredVariables(opts: {
  customerName: string;
  businessName: string;
  vehicleStr: string;
  jobNumber: string;
  portalUrl: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.vehicleStr,
    "4": opts.jobNumber,
    "5": opts.portalUrl,
  };
}

/**
 * Customer Welcome (cust_welcome_utility_v2_w2: HXbb23ba1d550c3c57e4d2d5339de7381d)
 * Template:
 * "Hi {{1}}!
 *  Welcome to {{2}}. 🚗
 * 
 *  Here are your account details to track your service:
 *  📱 Registered Phone: {{3}}
 *  🔗 Track your vehicle: {{4}}
 * 
 *  Thank you for choosing {{2}} team."
 */
export function buildCustomerWelcomeVariables(
  customerName: string,
  businessName: string,
  phone?: string,
  portalUrl?: string
): Record<string, string> {
  const firstName = customerName.trim().split(/\s+/)[0] || customerName;
  const vars: Record<string, string> = {
    "1": firstName,
    "2": businessName,
  };
  if (phone) vars["3"] = phone.trim();
  if (portalUrl) vars["4"] = portalUrl.trim();
  return vars;
}

/**
 * Service Reminder (service_reminder_exact_w2: HXd8cf20fdcb5badd5e482954213afa78f)
 * Template:
 * "Hi {{1}}, Friendly reminder from {{2}} regarding your vehicle.
 *  Reminder: {{3}} | Customer: {{4}} | Vehicle: {{5}} | Due: {{6}} | Note: {{7}}
 *  Book a slot when convenient – reply here or call us. — Team {{2}}"
 */
export function buildServiceReminderVariables(opts: {
  customerName: string;
  businessName: string;
  reminderType: string;
  vehicleStr: string;
  dueDate: string;
  note?: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.reminderType,
    "4": opts.customerName,
    "5": opts.vehicleStr,
    "6": opts.dueDate,
    "7": opts.note?.trim() || "Regular maintenance",
  };
}

/**
 * Payment Pending / Ledger Reminder (payment_pending_exact_v2_w2: HX1d70033a4bd7e7856f5304c0ea5963b0)
 * Template:
 * "Hi sir/ma'am, Your payment of {{1}} is pending on invoice {{2}}.
 *  View invoice: {{3}} | View full ledger statement: {{4}}
 *  Please clear the payment as soon as possible. Thank you, {{5}} team."
 */
export function buildPaymentPendingVariables(opts: {
  pendingAmount: string;
  invoiceNumber: string;
  invoiceUrl: string;
  statementUrl: string;
  businessName: string;
}): Record<string, string> {
  return {
    "1": opts.pendingAmount,
    "2": opts.invoiceNumber,
    "3": opts.invoiceUrl,
    "4": opts.statementUrl,
    "5": opts.businessName,
  };
}

/**
 * Inspection Report Ready (inspection_report_v2_w2: HX594ee70c444ae11d6336984d31f975eb)
 * Template:
 * "Hello {{2}}, Your vehicle {{3}} inspection report {{4}} is ready at {{5}}.
 *  Diagnostic summary: overall health is {{6}}... Address: {{7}} Need help? Contact us at {{8}}."
 */
export function buildInspectionReportVariables(opts: {
  customerName: string;
  vehicleStr: string;
  reportNumber: string;
  branchName: string;
  overallHealth: string;
  address: string;
  phone: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "2": firstName,
    "3": opts.vehicleStr,
    "4": opts.reportNumber,
    "5": opts.branchName,
    "6": opts.overallHealth,
    "7": opts.address,
    "8": opts.phone,
  };
}

/**
 * Booking Confirmed (booking_confirmed_v2_w2: HXb9cb59e5a900a7c96334dd0b30f4e363)
 * Template:
 * "Hi {{1}}! 👋
 *  Your booking has been confirmed at {{2}}. 🚗
 * 
 *  📋 Booking ID: {{3}}
 *  🚗 Vehicle: {{4}}
 *  🔧 Service: {{5}}
 *  📅 Date & Time: {{6}}
 * 
 *  Thank you for choosing {{2}} team."
 */
export function buildBookingConfirmedVariables(opts: {
  customerName: string;
  businessName: string;
  bookingId: string;
  vehicleStr: string;
  services: string;
  dateTimeStr: string;
  portalUrl?: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.bookingId,
    "4": opts.vehicleStr || "Vehicle",
    "5": opts.services || "General Service",
    "6": opts.dateTimeStr || "Scheduled Slot",
  };
}

/**
 * Membership Welcome (membership_welcome_v2_w2: HX939598e8bb4358a49548086a910c28c6)
 * Template:
 * "Hi {{1}}! 🎉
 *  Your {{3}} membership is now active at {{2}}! ⭐
 * 
 *  📅 Plan: {{4}}
 *  ✅ Valid until: {{5}}
 * 
 *  Thank you for choosing {{2}} team."
 */
export function buildMembershipWelcomeVariables(opts: {
  customerName: string;
  businessName: string;
  packageName: string;
  planTier?: string;
  validUntil?: string;
  customerPhone?: string;
  portalUrl?: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  let validStr = opts.validUntil?.trim() || "1 Year";
  if (opts.validUntil) {
    try {
      const d = new Date(opts.validUntil);
      if (!isNaN(d.getTime())) {
        validStr = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      }
    } catch {
      // keep fallback
    }
  }

  return {
    "1": firstName,
    "2": opts.businessName,
    "3": opts.packageName,
    "4": opts.planTier || "Active",
    "5": validStr,
  };
}

/**
 * Trial Expired (trial_expired_v1_w2: HXd66b1f003c93d1ba5fbc43ca3d2f1582)
 * Template:
 * "Hi {{1}}! ⚠️
 *  Your free trial for {{2}} on My Detail OS has expired.
 * 
 *  📅 Expiration Date: {{3}}
 *  🔗 Upgrade to an active plan to keep your operations running:
 *  {{4}}
 * 
 *  Thank you,
 *  Team My Detail OS."
 */
export function buildOwnerTrialExpiredVariables(opts: {
  ownerName: string;
  organizationName: string;
  expirationDate: string;
  upgradeUrl: string;
}): Record<string, string> {
  const firstName = opts.ownerName.trim().split(/\s+/)[0] || opts.ownerName;
  return {
    "1": firstName,
    "2": opts.organizationName,
    "3": opts.expirationDate,
    "4": opts.upgradeUrl.replace(/\/$/, ""),
  };
}

/**
 * Subscription Expired (subscription_expired_v1_w2: HXe813bf5bf78b5c2fc036944e684952d9)
 * Template:
 * "Hi {{1}}! ⚠️
 *  Your {{3}} subscription for {{2}} on My Detail OS has expired.
 * 
 *  📅 Expiration Date: {{4}}
 *  🔗 Renew your subscription to restore full access:
 *  {{5}}
 * 
 *  Thank you,
 *  Team My Detail OS."
 */
export function buildOwnerSubscriptionExpiredVariables(opts: {
  ownerName: string;
  organizationName: string;
  planName: string;
  expirationDate: string;
  renewalUrl: string;
}): Record<string, string> {
  const firstName = opts.ownerName.trim().split(/\s+/)[0] || opts.ownerName;
  return {
    "1": firstName,
    "2": opts.organizationName,
    "3": opts.planName,
    "4": opts.expirationDate,
    "5": opts.renewalUrl.replace(/\/$/, ""),
  };
}

/**
 * Trial Expiring Reminder (trial_expiring_reminder_v1_w2: HXd0df5af4e0e7d028854c1263109a2b0c)
 * Template:
 * "Hi {{1}}! ⏳
 *  Friendly reminder: your free trial for {{2}} on My Detail OS is expiring in {{3}}.
 * 
 *  📅 Expiration Date: {{4}}
 *  🔗 Upgrade your plan to maintain uninterrupted garage operations:
 *  {{5}}
 * 
 *  Thank you,
 *  Team My Detail OS."
 */
export function buildOwnerTrialExpiringReminderVariables(opts: {
  ownerName: string;
  organizationName: string;
  timeRemaining: string;
  expirationDate: string;
  upgradeUrl: string;
}): Record<string, string> {
  const firstName = opts.ownerName.trim().split(/\s+/)[0] || opts.ownerName;
  return {
    "1": firstName,
    "2": opts.organizationName,
    "3": opts.timeRemaining,
    "4": opts.expirationDate,
    "5": opts.upgradeUrl.replace(/\/$/, ""),
  };
}

/**
 * Subscription Expiring Reminder (sub_expiring_reminder_v1_w2: HX3f2e09e3bfe683bc28d593f63938a0f0)
 * Template:
 * "Hi {{1}}! ⏳
 *  Friendly reminder: your {{3}} subscription for {{2}} on My Detail OS is expiring in {{4}}.
 * 
 *  📅 Expiration Date: {{5}}
 *  🔗 Renew your subscription to maintain uninterrupted service:
 *  {{6}}
 * 
 *  Thank you,
 *  Team My Detail OS."
 */
export function buildOwnerSubscriptionExpiringReminderVariables(opts: {
  ownerName: string;
  organizationName: string;
  planName: string;
  timeRemaining: string;
  expirationDate: string;
  renewalUrl: string;
}): Record<string, string> {
  const firstName = opts.ownerName.trim().split(/\s+/)[0] || opts.ownerName;
  return {
    "1": firstName,
    "2": opts.organizationName,
    "3": opts.planName,
    "4": opts.timeRemaining,
    "5": opts.expirationDate,
    "6": opts.renewalUrl.replace(/\/$/, ""),
  };
}

/**
 * Pickup & Drop Update (pickup_drop_update_v2_w2: HX9023aa61396bb4dc8d12dc6c57815a27)
 * Template:
 * "Hi {{1}}! 🚗
 *  Here is an update on your vehicle {{2}} from {{3}}:
 * 
 *  📋 Status: {{4}}
 *  🚗 Vehicle: {{5}}
 *  👤 Driver: {{6}}
 *  📅 Scheduled: {{7}}
 * 
 *  Thank you for choosing {{3}} team."
 */
export function buildPickupDropUpdateVariables(opts: {
  customerName: string;
  serviceType: string;
  businessName: string;
  statusText: string;
  vehicleStr: string;
  driverName?: string;
  scheduledTimeOrDetails?: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName;
  return {
    "1": firstName,
    "2": opts.serviceType || "Pickup & Drop",
    "3": opts.businessName,
    "4": opts.statusText || "Updated",
    "5": opts.vehicleStr || "Vehicle",
    "6": opts.driverName?.trim() || "Assigned on dispatch",
    "7": opts.scheduledTimeOrDetails || "Scheduled as requested",
  };
}

/**
 * Customer Offer & Festive Coupon (customer_offer_coupon_v3_w2: HX3bf8b0fb0d7e2866c89a9e60bb8b3689)
 * Template:
 * "Hello {{1}}! 👋🎉
 * 
 *  Special festive offer from {{2}}! 🚗✨
 * 
 *  {{3}}
 * 
 *  Coupon code: {{4}}
 *  Discount: {{5}}
 *  Min. bill: {{6}}
 *  Valid: {{7}}
 * 
 *  Book your service and mention this code at the counter.
 * 
 *  Thank you,
 *  {{2}} team."
 */
export function buildCustomerOfferVariables(opts: {
  customerName: string;
  businessName: string;
  offerDetails: string;
  couponCode: string;
  discount: string;
  minBill: string;
  validity: string;
}): Record<string, string> {
  const firstName = opts.customerName.trim().split(/\s+/)[0] || opts.customerName.trim() || "there";
  const clean = (val: string | undefined, fallback: string) =>
    (val ?? "").replace(/[\r\n\t]+/g, " — ").trim() || fallback;

  return {
    "1": clean(firstName, "there"),
    "2": clean(opts.businessName, "MY DETAIL OS"),
    "3": clean(opts.offerDetails, "Festive offer on car detailing services"),
    "4": clean(opts.couponCode, "SPECIAL"),
    "5": clean(opts.discount, "Special Discount"),
    "6": clean(opts.minBill, "No minimum"),
    "7": clean(opts.validity, "Limited time offer"),
  };
}
