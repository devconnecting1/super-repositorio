import { addDays } from "date-fns";

import { format } from "@/lib/date";

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceTaxOption {
  id: string;
  name: string;
  rate: number;
}

export type InvoiceDiscountType = "fixed" | "percent";

export const INVOICE_PAPER_WIDTH = 816;
export const INVOICE_PAPER_HEIGHT = 1056;
export const INVOICE_PAPER_SCALE = 0.6;

export interface InvoiceFromDetails {
  name: string;
  email: string;
  phone: string;
  website: string;
  addressLines: string[];
  taxId: string;
  paymentAccountName: string;
  routingNumber: string;
  issuerName: string;
}

export interface InvoiceToDetails {
  id: string;
  name: string;
  email: string;
  addressLines: string[];
  taxId: string;
}

export interface InvoiceFormValues {
  referenceNumber: string;
  issuedDate: string;
  paymentDueDate: string;
  from: InvoiceFromDetails;
  to: InvoiceToDetails;
  taxId: string;
  discountType: InvoiceDiscountType;
  discountValue: number;
  items: InvoiceLineItem[];
}

const today = new Date();

export const defaultInvoiceValues: InvoiceFormValues = {
  referenceNumber: "FAT-0425",
  issuedDate: format(today, "yyyy-MM-dd"),
  paymentDueDate: format(addDays(today, 14), "yyyy-MM-dd"),
  from: {
    name: "Estúdio Ipê",
    email: "contato@estudioipe.example",
    phone: "+55 (11) 90000-0184",
    website: "estudioipe.example",
    addressLines: ["Rua das Acácias, 214", "São Paulo, SP"],
    taxId: "00.000.000/0001-00",
    paymentAccountName: "Banco Ipê Empresas",
    routingNumber: "0001 · Conta 00000-0",
    issuerName: "Matheus Moraes",
  },
  to: {
    id: "aiy-cap",
    name: "Ipê Capital",
    email: "financeiro@ipecapital.example",
    addressLines: ["Avenida do Contorno, 1000", "Belo Horizonte, MG"],
    taxId: "CNPJ 00.000.000/0001-00",
  },
  taxId: "vat",
  discountType: "fixed",
  discountValue: 40,
  items: [
    {
      id: "hosting",
      description: "Hospedagem em nuvem",
      quantity: 1,
      unitPrice: 3500,
    },
    {
      id: "analytics",
      description: "Relatório de análise de dados",
      quantity: 2,
      unitPrice: 750,
    },
    {
      id: "support",
      description: "Contrato de suporte técnico",
      quantity: 1,
      unitPrice: 400,
    },
  ],
};

export const invoiceTaxOptions: InvoiceTaxOption[] = [
  {
    id: "gst",
    name: "ISS",
    rate: 18,
  },
  {
    id: "vat",
    name: "ICMS",
    rate: 12,
  },
  {
    id: "service-tax",
    name: "Taxa de serviço",
    rate: 10,
  },
  {
    id: "none",
    name: "Sem imposto",
    rate: 0,
  },
];

export const invoiceClients: InvoiceToDetails[] = [
  {
    id: "bright-enterprises",
    name: "Empreendimentos Claridade",
    email: "financeiro@claridade.example",
    addressLines: ["Rua XV de Novembro, 450", "Curitiba, PR", "Brasil"],
    taxId: "CNPJ 00.000.000/0002-00",
  },
  defaultInvoiceValues.to,
  {
    id: "northline-gmbh",
    name: "Linha Norte Ltda.",
    email: "financeiro@linhanorte.example",
    addressLines: ["Rua das Castanheiras, 32", "Recife, PE", "Brasil"],
    taxId: "CNPJ 00.000.000/0003-00",
  },
];

export function getLineAmount(item?: InvoiceLineItem) {
  if (!item) return 0;

  const quantity = Number.isFinite(item.quantity) ? item.quantity : 0;
  const unitPrice = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;

  return quantity * unitPrice;
}

export function getInvoiceItems(invoice: InvoiceFormValues) {
  return invoice.items;
}

export function getInvoiceSubtotal(invoice: InvoiceFormValues) {
  return getInvoiceItems(invoice).reduce((subtotal, item) => subtotal + getLineAmount(item), 0);
}

export function getInvoiceTaxOption(invoice: InvoiceFormValues) {
  return invoiceTaxOptions.find((taxOption) => taxOption.id === invoice.taxId) ?? invoiceTaxOptions[0];
}

export function getInvoiceTax(invoice: InvoiceFormValues) {
  const taxRate = getInvoiceTaxOption(invoice).rate;

  return Math.max(getInvoiceSubtotal(invoice) - getInvoiceDiscount(invoice), 0) * (taxRate / 100);
}

export function getInvoiceDiscount(invoice: InvoiceFormValues) {
  const subtotal = getInvoiceSubtotal(invoice);
  const discountValue = Number.isFinite(invoice.discountValue) ? invoice.discountValue : 0;
  const discount = invoice.discountType === "percent" ? subtotal * (discountValue / 100) : discountValue;

  return Math.min(Math.max(discount, 0), subtotal);
}

export function getInvoiceTotal(invoice: InvoiceFormValues) {
  return Math.max(getInvoiceSubtotal(invoice) - getInvoiceDiscount(invoice), 0) + getInvoiceTax(invoice);
}
