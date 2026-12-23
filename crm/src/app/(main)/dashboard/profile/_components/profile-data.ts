interface PersonReference {
  name: string;
  role: string;
  initials: string;
}

export interface ProfileDocument {
  id: string;
  name: string;
  category: string;
  updatedAt: string;
  status: "Assinado" | "Vigente";
  isRestricted: boolean;
}

export interface ProfileRecord {
  name: string;
  preferredName: string;
  legalName: string;
  pronouns: string;
  initials: string;
  avatar: string;
  engagementStatus: "Ativo";
  jobTitle: string;
  jobLevel: string;
  department: string;
  team: string;
  currentProject: string;
  workEmail: string;
  personalEmail: string;
  workPhone: string;
  workplace: string;
  timeZone: string;
  contractorId: string;
  startDate: string;
  engagementLength: string;
  employmentType: string;
  weeklyHours: string;
  schedule: string;
  contractingEntity: string;
  noticePeriod: string;
  dateOfBirth: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  manager: PersonReference;
  bio: string;
  leavePolicy: string;
  annualLeaveAllowance: string;
  remainingLeave: string;
  carriedOverLeave: string;
  usedLeave: string;
  scheduledLeave: string;
  pendingLeaveRequests: string;
  leaveYear: string;
  nextLeave: string;
  lastWorkingDay: string;
  updatedBy: string;
  updatedAt: string;
  documents: ProfileDocument[];
}

export const profile: ProfileRecord = {
  name: "Matheus Moraes",
  preferredName: "Matheus",
  legalName: "Matheus Moraes",
  pronouns: "Não informado",
  initials: "MM",
  avatar: "",
  engagementStatus: "Ativo",
  jobTitle: "Consultor de tecnologia",
  jobLevel: "Sênior",
  department: "Produto",
  team: "Produto",
  currentProject: "CRM próprio",
  workEmail: "matheus@crm.example",
  personalEmail: "matheus.pessoal@crm.example",
  workPhone: "+55 (11) 90000-0148",
  workplace: "Remoto",
  timeZone: "UTC-3",
  contractorId: "EI-2301",
  startDate: "18 de março de 2022",
  engagementLength: "4 anos e 4 meses",
  employmentType: "Autônomo",
  weeklyHours: "40 horas",
  schedule: "Segunda a sexta · 09:00 às 17:30",
  contractingEntity: "Estúdio Ipê Tecnologia Ltda.",
  noticePeriod: "30 dias",
  dateOfBirth: "12 de maio de 1990",
  address: "Rua das Acácias, 100, São Paulo, SP",
  emergencyContact: "Amanda M. · Irmã",
  emergencyPhone: "+55 (11) 90000-0177",
  manager: {
    name: "Paula Cardoso",
    role: "Direção de produto",
    initials: "PC",
  },
  bio: "Matheus trabalha com tecnologia e IA no Brasil: implantação de sistemas, suporte e treinamento. No dia a dia, transforma processos complicados em ferramentas simples, para que as equipes trabalhem mais rápido e decidam melhor.",
  leavePolicy: "Folgas previstas em contrato",
  annualLeaveAllowance: "25 dias",
  remainingLeave: "18 dias",
  carriedOverLeave: "0 dia",
  usedLeave: "7 dias",
  scheduledLeave: "5 dias",
  pendingLeaveRequests: "0",
  leaveYear: "1 de janeiro a 31 de dezembro de 2026",
  nextLeave: "24 a 28 de agosto de 2026",
  lastWorkingDay: "3 de outubro de 2026",
  updatedBy: "Matheus Moraes",
  updatedAt: "8 de agosto de 2026",
  documents: [
    {
      id: "doc-1",
      name: "Contrato de prestação de serviço",
      category: "Contrato",
      updatedAt: "18 de mar. de 2022",
      status: "Assinado",
      isRestricted: false,
    },
    {
      id: "doc-2",
      name: "Acordo de confidencialidade",
      category: "Conformidade",
      updatedAt: "18 de mar. de 2022",
      status: "Assinado",
      isRestricted: true,
    },
    {
      id: "doc-4",
      name: "Ciência da política de segurança da informação",
      category: "Política",
      updatedAt: "8 de jan. de 2026",
      status: "Vigente",
      isRestricted: false,
    },
  ],
};
