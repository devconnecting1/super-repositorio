"use client";

import { Table01, type Invoice } from "./table-01";

const invoices = [
  {
    id: "FAT-1042",
    customer: "Jenipapo Design",
    email: "financeiro@jenipapodesign.example",
    status: "paid",
    amount: 980,
    dueDate: "2026-10-30",
  },
  {
    id: "FAT-1041",
    customer: "Serra Alta Software",
    email: "financeiro@serraaltasoftware.example",
    status: "pending",
    amount: 2450,
    dueDate: "2026-10-28",
  },
  {
    id: "FAT-1040",
    customer: "Aroeira & Sabiá",
    email: "contato@aroeiraesabia.example",
    status: "paid",
    amount: 1299,
    dueDate: "2026-10-25",
  },
  {
    id: "FAT-1039",
    customer: "Café da Enseada",
    email: "contas@cafedaenseada.example",
    status: "overdue",
    amount: 640,
    dueDate: "2026-10-20",
  },
  {
    id: "FAT-1038",
    customer: "Peroba Consultoria",
    email: "financeiro@perobaconsultoria.example",
    status: "paid",
    amount: 3200,
    dueDate: "2026-10-18",
  },
  {
    id: "FAT-1037",
    customer: "Estúdio Campo Aberto",
    email: "financeiro@estudiocampoaberto.example",
    status: "pending",
    amount: 1750,
    dueDate: "2026-10-16",
  },
  {
    id: "FAT-1036",
    customer: "Manacá Criativo",
    email: "contas@manacacriativo.example",
    status: "paid",
    amount: 860,
    dueDate: "2026-10-14",
  },
  {
    id: "FAT-1035",
    customer: "Empório Domingo",
    email: "contato@emporiodomingo.example",
    status: "overdue",
    amount: 1125,
    dueDate: "2026-10-12",
  },
] satisfies Invoice[];

export default function Example() {
  return <Table01 invoices={invoices} />;
}
