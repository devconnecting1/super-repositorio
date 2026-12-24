import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { NfsePage } from "@/server/nfse/page-data";

import { ModuleHeader } from "../../_components/module-header";
import { SAMPLE_NOTES } from "./data";
import { NoteList } from "./note-list";
import { SettingsForm } from "./settings-form";

export function Notes({ data }: { data: NfsePage }) {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader
        title="Notas fiscais"
        description={
          data.state === "demo"
            ? "Dados de exemplo: nenhuma nota é emitida."
            : "Nota de serviço (NFS-e) emitida a partir das cobranças."
        }
        chooseSegment={false}
      />
      {data.state === "demo" ? (
        <NoteList notes={SAMPLE_NOTES} demo />
      ) : (
        <>
          {data.locked ? (
            <Alert>
              <AlertTitle>Fora do seu plano</AlertTitle>
              <AlertDescription>{data.locked}</AlertDescription>
            </Alert>
          ) : (
            <>
              <Connection data={data} />
              {data.connection !== "none" && (
                <SettingsForm settings={data.settings} services={data.services} isOwner={data.isOwner} />
              )}
            </>
          )}
          <NoteList notes={data.notes} />
        </>
      )}
      <Button asChild variant="outline" className="self-start">
        <Link href="/dashboard/cobrancas" prefetch={false}>
          Ir para as cobranças
        </Link>
      </Button>
    </div>
  );
}

function Connection({ data }: { data: Extract<NfsePage, { state: "ready" }> }) {
  if (data.connection === "ready") {
    if (!data.test) return null;
    return (
      <Alert>
        <AlertTitle>Conta Asaas de teste</AlertTitle>
        <AlertDescription>As notas emitidas agora não valem de verdade.</AlertDescription>
      </Alert>
    );
  }
  const [title, text] = {
    none: [
      "Ligue o Asaas para emitir",
      "A nota sai pela conta Asaas da sua empresa, que precisa ter CNPJ. Ligue a conta na tela de cobranças. O Asaas cobra cada nota emitida.",
    ],
    "no-fiscal-info": [
      "Falta preencher os dados fiscais no Asaas",
      "No painel do Asaas, preencha as informações de nota fiscal: inscrição municipal e certificado digital ou a senha da prefeitura. O SIGRA não pede nem guarda essas senhas.",
    ],
    unreachable: ["O Asaas não respondeu", "Tente de novo em instantes. A lista abaixo mostra o que já está salvo."],
  }[data.connection];

  return (
    <Alert>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  );
}
