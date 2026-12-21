/** Row shape for the GSTR-2 purchase report. */

export type Gstr2PurchaseDummyRow = {
  id: string;
  gstin: string;
  /** Supplier / vendor name */
  vendorName: string;
  stateCode: string;
  stateName: string;
  invoiceNo: string;
  originalInvoiceNo?: string;
  invoiceDate: string;
  invoiceValue: number;
  invoiceType: string;
  taxPercent: number;
  taxableValue: number;
  sgst: number;
  cgst: number;
  igst: number;
  cess: number;
};
