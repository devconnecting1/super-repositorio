"use client";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@blocos/blocks-ui/components/attachment";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { FileArchiveIcon, FileTextIcon, XIcon } from "lucide-react";
import { useState } from "react";

const arquivos = [
  { nome: "proposta-estudio-ipe.pdf", detalhe: "240 KB", situacao: "done" },
  { nome: "contrato-locacao.pdf", detalhe: "Enviando", situacao: "uploading" },
  { nome: "fotos-do-imovel.zip", detalhe: "Passou de 10 MB", situacao: "error" },
] as const;

export default function Example() {
  const [lista, setLista] = useState<readonly (typeof arquivos)[number][]>(arquivos);

  return (
    <ul className="flex w-full flex-wrap justify-center gap-3">
      {lista.map((arquivo) => (
        <li key={arquivo.nome} className="min-w-0">
          <Attachment state={arquivo.situacao} className="w-64">
            <AttachmentMedia>
              {arquivo.situacao === "uploading" ? (
                <Spinner aria-label="Enviando" />
              ) : arquivo.nome.endsWith(".zip") ? (
                <FileArchiveIcon />
              ) : (
                <FileTextIcon />
              )}
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{arquivo.nome}</AttachmentTitle>
              <AttachmentDescription>{arquivo.detalhe}</AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction
                aria-label={`Remover ${arquivo.nome}`}
                onClick={() => setLista((atual) => atual.filter((item) => item.nome !== arquivo.nome))}
              >
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        </li>
      ))}
    </ul>
  );
}
