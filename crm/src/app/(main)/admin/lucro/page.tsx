import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import bundled from "@/data/profit-sheet.json";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Sheet } from "@/lib/xlsx";
import { getPresentation } from "@/server/session";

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
  if (await getPresentation()) redirect("/admin");

  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect("/admin");
  const { problem, saved } = await loadSheet();
  // Sem uma planilha enviada pela tela, vale a que está guardada no código (src/data/profit-sheet.json).
  const sheets = (saved?.sheets ?? bundled) as Sheet[];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight">Lucro</h1>
        <p className="text-muted-foreground text-sm">
          {saved
            ? `${saved.file_name}, enviada em ${savedAt.format(new Date(saved.updated_at))}. Só o administrador vê.`
            : "Lucro por mês em cada cenário de clientes. Só o administrador vê."}
        </p>
      </div>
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
      <Link href="/dashboard/default" prefetch={false} className="text-sm underline underline-offset-4">
        Voltar ao painel
      </Link>
    </main>
  );
}
