// Um projeto do Supabase por cliente, em organizações de até 5 projetos. Aqui ficam só as escolhas, sem rede.
// Só entram as organizações chamadas "SIGRA", "SIGRA 2", "SIGRA 3"...; o projeto central conta como um.

export const PROJECTS_PER_ORG = 5;

export interface Org {
  slug: string;
  name: string;
  /** "free", "pro"... como o Supabase responde. */
  plan: string;
  /** Projetos que existem nela hoje. */
  projects: number;
}

const NAME = /^SIGRA(?: ([2-9]|[1-9]\d+))?$/;

const number = (name: string) => Number(NAME.exec(name)?.[1] ?? 1);

export const sigraOrgs = <T extends { name: string }>(orgs: T[]) =>
  orgs.filter((org) => NAME.test(org.name)).sort((a, b) => number(a.name) - number(b.name));

/** A primeira organização paga com vaga. Cliente pagante nunca vai para uma grátis: ela pausa e não tem cópia. */
export function chooseOrg(orgs: Org[]) {
  return sigraOrgs(orgs).find((org) => org.plan !== "free" && org.projects < PROJECTS_PER_ORG) ?? null;
}

/**
 * O nome da organização a criar agora, ou null. Cria antes de faltar: quando sobra uma vaga ou nenhuma nas pagas e
 * não há outra já esperando o Pro. Assinar o Pro é no painel do Supabase, com o cartão do dono.
 */
export function nextOrgName(orgs: Org[]) {
  const mine = sigraOrgs(orgs);
  const paid = mine.filter((org) => org.plan !== "free");
  const room = paid.reduce((sum, org) => sum + Math.max(0, PROJECTS_PER_ORG - org.projects), 0);
  if (room > 1 || mine.some((org) => org.plan === "free")) return null;
  const last = mine.at(-1);
  return last ? `SIGRA ${number(last.name) + 1}` : "SIGRA";
}

/** O tamanho do servidor de cada plano. */
export const instanceSize = (plan: string | null | undefined) => (plan === "essencial" ? "micro" : "small");

export const projectName = (companyId: string) => `sigra-${companyId.replaceAll("-", "").slice(0, 16)}`;
