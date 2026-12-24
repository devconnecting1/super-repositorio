// A equipe da empresa: o dono da conta e quem entrou por convite dele.
import type { SegmentId } from "@/data/segments";
import { firstName } from "@/lib/whatsapp";

export type Role = "owner" | "member";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Invite {
  id: string;
  name: string;
  /** Quando o link deixa de valer, em ISO. */
  expiresAt: string;
}

/** Página do convite. O código no fim é o que dá a entrada. */
export const INVITE_PATH = "/auth/v2/convite";

/** Como chamar quem entrou por convite, conforme o segmento. */
export function roleName(role: Role, segment: SegmentId) {
  if (role === "owner") return "Dono da conta";
  return segment === "imobiliaria" ? "Corretor" : "Da equipe";
}

/** Sem nome no cadastro, vale o começo do e-mail. */
export function memberName(name: string, email: string) {
  return name.trim() || email.split("@")[0] || "Sem nome";
}

/** O nome do responsável, ou o que mostrar quando não há. */
export function responsibleName(team: TeamMember[], id: string | undefined) {
  return team.find((member) => member.id === id)?.name ?? "Sem responsável";
}

/** Só o primeiro nome, para caber na lista. Com dois iguais na equipe, o nome inteiro. */
export function shortResponsibleName(team: TeamMember[], id: string | undefined) {
  const member = team.find((item) => item.id === id);
  if (!member) return "Sem responsável";
  const first = firstName(member.name);
  return team.some((other) => other.id !== id && firstName(other.name) === first) ? member.name : first;
}

/** Equipe fictícia do modo apresentação. A primeira é quem está usando. */
export const SAMPLE_TEAM: TeamMember[] = [
  { id: "apresentacao", name: "Marina Duarte", email: "marina@sigra.example", role: "owner" },
  { id: "apresentacao-2", name: "Renata Alves", email: "renata@sigra.example", role: "member" },
  { id: "apresentacao-3", name: "Caio Sales", email: "caio@sigra.example", role: "member" },
];
