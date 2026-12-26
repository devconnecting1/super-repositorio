// Leva cada empresa da fila até o projeto pronto: escolhe a organização, cria o projeto, espera subir, aplica o
// banco do SIGRA e copia os dados dela (server/client-project). Só roda com SIGRA_PROJETO_POR_CLIENTE=1 e o token
// do dono, porque cada projeto custa dinheiro.

import { isVaultReady, seal } from "@/lib/cofre";
import { chooseOrg, instanceSize, nextOrgName, type Org, projectName, sigraOrgs } from "@/lib/provision";
import { createAdminClient, type SupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { finishProject } from "@/server/client-project/setup";

import { type ManagementApi, managementApi } from "./management";
import { randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export function provisioning() {
  const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
  const admin = createAdminClient();
  if (process.env.SIGRA_PROJETO_POR_CLIENTE !== "1" || !token || !admin || !isVaultReady()) return null;
  return { admin, api: managementApi(token) };
}

interface Context {
  admin: SupabaseAdmin;
  api: ManagementApi;
}

type Status = "fila" | "aguardando_org" | "criando" | "configurando" | "pronto" | "erro";

interface Row {
  company_id: string;
  status: Status;
  project_ref: string | null;
}

type Change = Database["public"]["Tables"]["client_projects"]["Update"];

async function save(admin: SupabaseAdmin, companyId: string, change: Change) {
  const { error } = await admin
    .from("client_projects")
    .update({ detail: null, ...change, updated_at: new Date().toISOString() })
    .eq("company_id", companyId);
  if (error) throw new Error(error.message);
}

/** As organizações do SIGRA com o plano e quantos projetos cada uma tem. */
async function organizations(api: ManagementApi) {
  const mine = sigraOrgs(await api.organizations());
  return Promise.all(
    mine.map(async (org) => {
      const slug = org.slug ?? org.id;
      const [{ plan }, { projects }] = await Promise.all([api.organization(slug), api.projects(slug)]);
      const alive = projects.filter((project) => project.status !== "REMOVED");
      return { slug, name: org.name, plan: plan ?? "free", projects: alive.length, list: alive };
    }),
  );
}

/** Se vai faltar vaga, já deixa a próxima organização criada, só esperando o Pro. */
async function prepareNext(api: ManagementApi, orgs: Org[]) {
  const name = nextOrgName(orgs);
  if (name) await api.createOrganization(name);
  return name;
}

async function create({ admin, api }: Context, companyId: string) {
  const orgs = await organizations(api);
  const name = projectName(companyId);
  // Se uma tentativa anterior criou o projeto e não anotou, usa o mesmo: nunca dois por empresa.
  const existing = orgs.flatMap((org) => org.list.map((item) => ({ ...item, org }))).find((item) => item.name === name);
  if (existing) {
    return save(admin, companyId, { status: "criando", project_ref: existing.ref, org_name: existing.org.name });
  }

  const org = chooseOrg(orgs);
  if (!org) {
    const next = (await prepareNext(api, orgs)) ?? orgs.find((item) => item.plan === "free")?.name ?? "SIGRA";
    return save(admin, companyId, {
      status: "aguardando_org",
      org_name: next,
      detail: `Assine o Pro na organização ${next}, no painel do Supabase.`,
    });
  }

  // Só quem consegue passar a linha para "criando" cria: dois avisos ao mesmo tempo não criam dois.
  const claim = await admin
    .from("client_projects")
    .update({ status: "criando", updated_at: new Date().toISOString() })
    .eq("company_id", companyId)
    .in("status", ["fila", "aguardando_org"])
    .is("project_ref", null)
    .select("company_id");
  if (claim.error) throw new Error(claim.error.message);
  if (claim.data.length === 0) return;

  const subscription = await admin.from("subscriptions").select("plan").eq("company_id", companyId).maybeSingle();
  if (subscription.error) throw new Error(subscription.error.message);
  const password = randomBytes(24).toString("base64url");
  // A senha é guardada antes de criar: o Supabase não deixa ler depois.
  await save(admin, companyId, {
    status: "criando",
    org_name: org.name,
    db_password: seal(password, companyId, "senha-banco"),
  });
  const project = await api.createProject({
    name,
    organization_slug: org.slug,
    db_pass: password,
    region_selection: { type: "specific", code: "sa-east-1" },
    desired_instance_size: instanceSize(subscription.data?.plan),
  });
  await save(admin, companyId, { status: "criando", project_ref: project.ref ?? project.id });
  org.projects += 1;
  await prepareNext(api, orgs);
}

/** As migrações do repositório, na ordem. Vão junto na publicação pelo next.config. */
async function migrations() {
  const folder = path.join(process.cwd(), "supabase", "migrations");
  const files = (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort();
  return Promise.all(
    files.map(async (file) => ({
      name: file.replace(/\.sql$/, ""),
      query: await readFile(path.join(folder, file), "utf8"),
    })),
  );
}

async function step(context: Context, row: Row) {
  const { admin, api } = context;
  if (row.status === "fila" || row.status === "aguardando_org") return create(context, row.company_id);
  if (!row.project_ref) return;

  if (row.status === "criando") {
    const services = await api.health(row.project_ref);
    if (services.length > 0 && services.every((service) => service.status === "ACTIVE_HEALTHY")) {
      await save(admin, row.company_id, { status: "configurando" });
    }
    return;
  }

  const ref = row.project_ref;
  const applied = new Set((await api.migrations(ref)).map((migration) => migration.name));
  for (const migration of await migrations()) {
    if (!applied.has(migration.name)) await api.migrate(ref, migration.name, migration.query);
  }
  // Fica em "configurando" até os dados da empresa estarem copiados: enquanto isso, o SIGRA usa o central.
  await finishProject({
    central: admin,
    api,
    companyId: row.company_id,
    ref,
    save: (change) => save(admin, row.company_id, change),
  });
}

/** Um passo de cada empresa da fila. Devolve quantas ainda estão subindo. */
export async function runProvisioning(context: Context) {
  const { data, error } = await context.admin
    .from("client_projects")
    .select("company_id, status, project_ref")
    .in("status", ["fila", "aguardando_org", "criando", "configurando"])
    .order("created_at");
  if (error) throw new Error(error.message);

  let busy = 0;
  for (const row of data) {
    try {
      await step(context, row);
      if (row.status !== "aguardando_org") busy += 1;
    } catch (failure) {
      console.error("projeto do cliente:", failure);
      const detail = failure instanceof Error ? failure.message : "Falhou.";
      await save(context.admin, row.company_id, { status: "erro", detail: detail.slice(0, 300) });
    }
  }
  return busy;
}

const PAUSE = 20_000;

/** Segue a fila por até 4 minutos, o tempo de um projeto novo subir. O que sobrar continua no próximo aviso. */
export async function provisionUntilReady() {
  const context = provisioning();
  if (!context) return;
  const until = Date.now() + 4 * 60_000;
  while ((await runProvisioning(context)) > 0 && Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, PAUSE));
  }
}
