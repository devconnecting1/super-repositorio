import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RECEIVING_PATH } from "@/lib/settings";
import type { NfsePage } from "@/server/nfse/page-data";

import { ModuleHeader } from "../../_components/module-header";
import { SAMPLE_NOTES } from "./data";
import { NoteList } from "./note-list";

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
            <Connection data={data} />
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

/** O que falta para a nota sair, com o caminho até Configurações, onde se resolve. */
function Connection({ data }: { data: Extract<NfsePage, { state: "ready" }> }) {
  const link = (label: string) => (
    <Button asChild variant="outline" size="sm" className="mt-2">
      <Link href={RECEIVING_PATH} prefetch={false} scroll={false}>
        {label}
      </Link>
    </Button>
  );

  if (data.connection === "ready" && data.settings) {
    return (
      <div className="flex flex-col gap-3">
        {data.test && (
          <Alert>
            <AlertTitle>Conta Asaas de teste</AlertTitle>
            <AlertDescription>As notas emitidas agora não valem de verdade.</AlertDescription>
          </Alert>
        )}
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
          Serviço da nota: {data.settings.serviceName}.
          <Link href={RECEIVING_PATH} prefetch={false} scroll={false} className="underline underline-offset-4">
            Mudar em Configurações
          </Link>
        </p>
      </div>
    );
  }

  const [title, text, label] = {
    none: [
      "Ligue o Asaas para emitir",
      "A nota sai pela conta Asaas da sua empresa, que precisa ter CNPJ. O Asaas cobra cada nota emitida.",
      "Ligar em Configurações",
    ],
    ready: [
      "Preencha os dados da nota",
      "Antes da primeira nota, diga qual é o serviço e a alíquota do ISS.",
      "Preencher em Configurações",
    ],
    "no-fiscal-info": [
      "Falta preencher os dados fiscais no Asaas",
      "No painel do Asaas, preencha as informações de nota fiscal: inscrição municipal e certificado digital ou a senha da prefeitura. O SIGRA não pede nem guarda essas senhas.",
      "Ver em Configurações",
    ],
    unreachable: [
      "O Asaas não respondeu",
      "Tente de novo em instantes. A lista abaixo mostra o que já está salvo.",
      "Ver em Configurações",
    ],
  }[data.connection];

  return (
    <Alert>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {text}
        <div>{link(label)}</div>
      </AlertDescription>
    </Alert>
  );
}
