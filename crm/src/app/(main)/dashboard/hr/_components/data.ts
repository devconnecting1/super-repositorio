import { BriefcaseBusiness, CalendarDays, UserRoundMinus, UserRoundPlus, Users } from "lucide-react";

export const departments = [
  "Finanças",
  "Desenvolvimento",
  "Design",
  "Marketing",
  "Vendas",
  "Recursos humanos",
  "Operações",
  "Suporte",
];

export const overtimePeriods = [
  {
    value: "this-month",
    label: "Este mês",
    data: { approved: 98, pending: 20, rejected: 8 },
  },
  {
    value: "last-month",
    label: "Mês passado",
    data: { approved: 84, pending: 10, rejected: 6 },
  },
  {
    value: "last-3-months",
    label: "Últimos 3 meses",
    data: { approved: 254, pending: 36, rejected: 20 },
  },
];

export const genderByAgeGroup = [
  { ageGroup: "20–24", female: 12, male: 25 },
  { ageGroup: "25–29", female: 34, male: 18 },
  { ageGroup: "30–34", female: 22, male: 38 },
  { ageGroup: "35–39", female: 30, male: 20 },
  { ageGroup: "40–44", female: 14, male: 24 },
  { ageGroup: "45–49", female: 16, male: 7 },
  { ageGroup: "50+", female: 8, male: 4 },
];

export const employeeTenure = [
  { years: "<1 ano", employees: 42 },
  { years: "1–2 anos", employees: 76 },
  { years: "3–5 anos", employees: 94 },
  { years: "6–9 anos", employees: 44 },
  { years: "10+ anos", employees: 16 },
];

export const hiringPipeline = [
  { stage: "Inscritos", candidates: 124 },
  { stage: "Triagem", candidates: 38 },
  { stage: "Avaliação", candidates: 24 },
  { stage: "Entrevista", candidates: 18 },
  { stage: "Proposta", candidates: 6 },
];

export const kpiMetrics = [
  {
    label: "Total de pessoas",
    value: "272",
    icon: Users,
    change: "+6%",
    comparison: "contra o mês passado",
  },
  {
    label: "Contratações",
    value: "18",
    icon: UserRoundPlus,
    change: "+4",
    comparison: "contra o mês passado",
  },
  {
    label: "Vagas abertas",
    value: "12",
    icon: BriefcaseBusiness,
    change: "",
    comparison: "5 departamentos contratando",
  },
  {
    label: "De licença hoje",
    value: "8",
    icon: CalendarDays,
    change: "",
    comparison: "3 voltam amanhã",
  },
  {
    label: "Desligamentos",
    value: "6",
    icon: UserRoundMinus,
    change: "",
    comparison: "Este mês",
  },
];

export const attendanceData = [
  { date: "2026-11-02", present: 208, onLeave: 18, absent: 9 },
  { date: "2026-11-03", present: 248, onLeave: 7, absent: 4 },
  { date: "2026-11-04", present: 178, onLeave: 28, absent: 14 },
  { date: "2026-11-05", present: 236, onLeave: 12, absent: 6 },
  { date: "2026-11-06", present: 162, onLeave: 24, absent: 10 },
  { date: "2026-11-09", present: 222, onLeave: 9, absent: 5 },
  { date: "2026-11-10", present: 194, onLeave: 32, absent: 16 },
  { date: "2026-11-11", present: 254, onLeave: 6, absent: 3 },
  { date: "2026-11-12", present: 172, onLeave: 26, absent: 18 },
  { date: "2026-11-13", present: 148, onLeave: 35, absent: 12 },
  { date: "2026-11-16", present: 232, onLeave: 14, absent: 8 },
  { date: "2026-11-17", present: 184, onLeave: 30, absent: 15 },
  { date: "2026-11-18", present: 258, onLeave: 5, absent: 3 },
  { date: "2026-11-19", present: 216, onLeave: 20, absent: 11 },
  { date: "2026-11-20", present: 168, onLeave: 8, absent: 19 },
];
