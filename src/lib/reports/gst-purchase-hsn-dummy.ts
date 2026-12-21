/** Row shape for the GST Purchase (With HSN) report. */

export type GstPurchaseHsnDummyRow = {
  id: string;
  date: string;
  invoiceNo: string;
  originalInvNo: string;
  partyGstin: string;
  partyName: string;
  itemName: string;
  hsn: string;
  qty: number;
  priceUnit: number;
  sgst: number;
  cgst: number;
  igst: number;
  amount: number;
};
