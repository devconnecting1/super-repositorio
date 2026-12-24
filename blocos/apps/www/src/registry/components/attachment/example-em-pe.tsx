"use client";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@blocos/blocks-ui/components/attachment";
import { FileTextIcon, ImageIcon, MapIcon } from "lucide-react";

const arquivos = [
  { nome: "fachada.jpg", tipo: "Foto", icone: ImageIcon },
  { nome: "planta.pdf", tipo: "Planta", icone: MapIcon },
  { nome: "contrato.pdf", tipo: "Contrato", icone: FileTextIcon },
  { nome: "cozinha.jpg", tipo: "Foto", icone: ImageIcon },
];

export default function Example() {
  return (
    <AttachmentGroup className="w-full" aria-label="Arquivos do imóvel">
      {arquivos.map(({ nome, tipo, icone: Icone }) => (
        <Attachment key={nome} orientation="vertical">
          <AttachmentMedia>
            <Icone />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{nome}</AttachmentTitle>
            <AttachmentDescription>{tipo}</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
      ))}
    </AttachmentGroup>
  );
}
