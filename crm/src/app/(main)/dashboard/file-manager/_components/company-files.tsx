"use client";

import { type ChangeEvent, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { Download, FileText, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDay } from "@/lib/brazil-date";
import { FILES_BUCKET, MAX_FILE_BYTES } from "@/lib/files";
import { searchable } from "@/lib/utils";
import { deleteFile, fileLink, prepareUpload } from "@/server/file-actions";

import { RowActions } from "../../_components/row-actions";
import { EmptyList, PageTitle } from "../../_components/stats";
import type { CompanyFile } from "./company-data";

function sizeText(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
}

/** O dia do envio no Brasil, "31/01/2026". */
function dayText(value: string) {
  if (!value) return "";
  return formatDay(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(value)));
}

/** Envia direto do navegador para a pasta da empresa, com a autorização que o servidor deu. */
async function upload(file: File) {
  const ticket = await prepareUpload({ name: file.name, size: file.size });
  if (!ticket.ok) return ticket.error;
  const { createClient } = await import("@supabase/supabase-js");
  const storage = createClient(ticket.url, ticket.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await storage.storage.from(FILES_BUCKET).uploadToSignedUrl(ticket.path, ticket.token, file);
  return error ? `Não consegui enviar ${file.name}.` : null;
}

export function CompanyFiles({
  files: stored,
  demo = false,
}: {
  files: CompanyFile[];
  /** Modo apresentação: o arquivo escolhido não sai do aparelho. */
  demo?: boolean;
}) {
  const [samples, setSamples] = useState(stored);
  const files = demo ? samples : stored;
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const term = searchable(query);
  const visible = files.filter((file) => searchable(file.name).includes(term));

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = "";
    if (chosen.length === 0) return;
    const tooBig = chosen.find((file) => file.size > MAX_FILE_BYTES);
    if (tooBig) return toast.error(`${tooBig.name} passa de 20 MB.`);

    if (demo) {
      const createdAt = new Date().toISOString();
      return setSamples((list) => [
        ...chosen.map((file, index) => ({
          path: `apresentacao/novo-${list.length + index}`,
          name: file.name,
          size: file.size,
          createdAt,
        })),
        ...list,
      ]);
    }

    setBusy(true);
    try {
      for (const file of chosen) {
        const problem = await upload(file);
        if (problem) toast.error(problem);
      }
    } catch {
      toast.error("Sem conexão com o servidor. Tente de novo.");
    }
    setBusy(false);
    router.refresh();
  }

  async function download(file: CompanyFile) {
    if (demo) return toast.info("Arquivo de exemplo: no modo apresentação nada é baixado.");
    const link = await fileLink(file.path).catch(() => null);
    if (!link?.ok) return toast.error(link?.error ?? "Não consegui baixar.");
    window.location.assign(link.url);
  }

  async function remove(file: CompanyFile) {
    if (demo) return setSamples((list) => list.filter((item) => item.path !== file.path));
    setBusy(true);
    const result = await deleteFile(file.path).catch(() => null);
    setBusy(false);
    if (!result?.ok) toast.error(result?.error ?? "Não consegui excluir.");
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <PageTitle
        title="Arquivos"
        description={
          demo
            ? "Arquivos de exemplo. O que for escolhido aqui não é enviado a lugar nenhum."
            : "Contratos, fotos e documentos da empresa, até 20 MB cada."
        }
      >
        <Button disabled={busy} onClick={() => input.current?.click()}>
          <Upload aria-hidden data-icon="inline-start" />
          {busy ? "Aguarde..." : "Enviar arquivo"}
        </Button>
        <input ref={input} type="file" multiple className="sr-only" tabIndex={-1} onChange={choose} />
      </PageTitle>

      {files.length > 0 && (
        <Input
          type="search"
          aria-label="Buscar arquivo"
          placeholder="Buscar"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="sm:max-w-sm"
        />
      )}

      {visible.length === 0 ? (
        <EmptyList>
          {files.length === 0 ? "Nenhum arquivo ainda. Envie o primeiro pelo botão acima." : "Nada encontrado."}
        </EmptyList>
      ) : (
        <ul className="bg-card divide-y rounded-lg border">
          {visible.map((file) => (
            <li key={file.path} className="flex items-center gap-3 p-3">
              <FileText aria-hidden className="text-muted-foreground size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-muted-foreground text-xs">
                  {sizeText(file.size)} · {dayText(file.createdAt)}
                </p>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={`Baixar ${file.name}`} onClick={() => download(file)}>
                <Download aria-hidden />
              </Button>
              <RowActions label={file.name} disabled={busy} onDelete={() => remove(file)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
