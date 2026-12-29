import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import bundled from "@/data/profit-sheet.json";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Sheet } from "@/lib/xlsx";
import { getPresentation } from "@/server/session";

import { PageTitle } from "../../_components/stats";
import { SheetViewer } from "./_components/sheet-viewer";
import { UploadForm } from "./_components/upload-form";

export const metadata: Metadata = {
  title: "Lucro",
  robots: { index: false, follow: false },
};

const savedAt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

async function loadSheet() {
  const admin = createAdminClient();
  if (!admin) return { problem: "Falta a chave secreta do Supabase neste site.", saved: null };
  const found = await admin.from("profit_sheets").select("file_name, sheets, updated_at").eq("id", 1).maybeSingle();
  if (found.error) {
    console.error("planilha de lucro: não consegui ler", found.error.message);
    return { problem: "Não consegui ler a planilha. Tente de novo.", saved: null };
  }
  return { problem: null, saved: found.data };
}

export default async function Page() {
  // Custos e lucros: ficam fechados durante uma apresentação.
  if (await getPresentation()) redirect(ADMIN_PATH);

  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect(ADMIN_PATH);
  const { problem, saved } = await loadSheet();
  // Sem uma planilha enviada pela tela, vale a que está guardada no código (src/data/profit-sheet.json).
  const sheets = (saved?.sheets ?? bundled) as Sheet[];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageTitle
        title="Lucro"
        description={
          saved
            ? `${saved.file_name}, enviada em ${savedAt.format(new Date(saved.updated_at))}. Só o administrador vê.`
            : "Lucro por mês em cada cenário de clientes. Só o administrador vê."
        }
      />
      {problem ? (
        <p className="text-sm">{problem}</p>
      ) : (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer underline underline-offset-4">Trocar a planilha</summary>
          <div className="pt-3">
            <UploadForm />
          </div>
        </details>
      )}
      <SheetViewer sheets={sheets} />
    </div>
  );
}
