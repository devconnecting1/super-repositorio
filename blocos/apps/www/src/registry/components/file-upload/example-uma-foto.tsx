"use client";

import { FileUpload, type UploadHandler } from "./file-upload";

/** Envio de mentira: termina em um instante e nada sai do aparelho. */
const simular: UploadHandler = () => new Promise((resolve) => setTimeout(resolve, 900));

export default function Example() {
  return (
    <FileUpload
      onUpload={simular}
      accept="image/*"
      multiple={false}
      maxSize={2 * 1024 * 1024}
      label="Foto do perfil"
      hint="Imagem de até 2 MB"
    />
  );
}
