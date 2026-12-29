"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";

import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";

import type { SaveResult } from "./data-actions";
import { provisioning, provisionUntilReady } from "./provision/run";
import { getPresentation } from "./session";

/** Continua a fila de projetos, por exemplo depois de assinar o Pro na organização nova. */
export async function continueProjects(): Promise<SaveResult> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) return { ok: false, error: "Entre de novo em /admin." };
  if (await getPresentation()) return { ok: false, error: "Saia da apresentação para continuar." };
  const context = provisioning();
  if (!context) return { ok: false, error: "A criação de um projeto por cliente está desligada neste site." };

  // Quem deu erro volta: sem projeto, para a fila; com projeto, de onde parou.
  const projects = () => context.admin.from("client_projects");
  const [fresh, started] = await Promise.all([
    projects().update({ status: "fila" }).eq("status", "erro").is("project_ref", null),
    projects().update({ status: "criando" }).eq("status", "erro").not("project_ref", "is", null),
  ]);
  if (fresh.error || started.error) return { ok: false, error: "Não consegui continuar. Tente de novo." };

  after(() => provisionUntilReady());
  revalidatePath("/dashboard/admin/assinaturas");
  return { ok: true };
}
