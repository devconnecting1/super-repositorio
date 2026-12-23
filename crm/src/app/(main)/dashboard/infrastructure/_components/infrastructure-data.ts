import type { SimpleIcon } from "simple-icons";
import { siNextdotjs, siNodedotjs, siReact, siRemix } from "simple-icons";

export interface InfrastructureEnvironment {
  domain: string;
  platform: {
    name: string;
    icon: SimpleIcon;
  };
  environment: "Vencido" | "Produção" | "Homologação";
  status: "No ar" | "Com falha";
  latency: string;
  uptime: string;
  server: string;
  countryCode: string;
  plan: string;
  resources: {
    cpu: number;
    ram: number;
    disk: number;
  };
}

export interface InfrastructureGroup {
  name: string;
  organization: string;
  rows: InfrastructureEnvironment[];
}

export const infrastructureGroups: InfrastructureGroup[] = [
  {
    name: "Console administrativo",
    organization: "Estúdio Ipê",
    rows: [
      {
        domain: "sigra.example/painel",
        platform: {
          name: "Next.js",
          icon: siNextdotjs,
        },
        environment: "Vencido",
        status: "Com falha",
        latency: "86ms",
        uptime: "8 d 23 h",
        server: "Hetzner Cloud",
        countryCode: "DE",
        plan: "CX33, Falkenstein",
        resources: { cpu: 60, ram: 73, disk: 41 },
      },
    ],
  },
  {
    name: "Análises",
    organization: "Ipê Capital",
    rows: [
      {
        domain: "sigra.example/analises",
        platform: {
          name: "React",
          icon: siReact,
        },
        environment: "Produção",
        status: "No ar",
        latency: "246ms",
        uptime: "9 d 23 h",
        server: "AWS",
        countryCode: "BR",
        plan: "sa-east-1, São Paulo",
        resources: { cpu: 49, ram: 42, disk: 44 },
      },
      {
        domain: "sigra.example/relatorios",
        platform: {
          name: "Remix",
          icon: siRemix,
        },
        environment: "Homologação",
        status: "No ar",
        latency: "110ms",
        uptime: "9 d 23 h",
        server: "Azure",
        countryCode: "EE",
        plan: "Norte da Europa, Tallinn",
        resources: { cpu: 37, ram: 46, disk: 64 },
      },
    ],
  },
  {
    name: "Kanban",
    organization: "Vitrine",
    rows: [
      {
        domain: "sigra.example/kanban",
        platform: {
          name: "Node.js",
          icon: siNodedotjs,
        },
        environment: "Produção",
        status: "No ar",
        latency: "25ms",
        uptime: "10 d 23 h",
        server: "Servidor físico / personalizado",
        countryCode: "DE",
        plan: "EX101, Falkenstein",
        resources: { cpu: 1, ram: 21, disk: 4 },
      },
    ],
  },
  {
    name: "Caixa de entrada",
    organization: "Grupo Ipê",
    rows: [],
  },
];
