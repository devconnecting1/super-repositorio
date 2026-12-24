"use client";

import { FileUpload, type UploadHandler } from "./file-upload";

/** Envio de mentira, só para a demonstração: nada sai do seu aparelho. */
const simular: UploadHandler = (_arquivo, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let porcentagem = 0;
    const relogio = setInterval(() => {
      porcentagem += 20;
      onProgress(porcentagem);
      if (porcentagem >= 100) {
        clearInterval(relogio);
        resolve();
      }
    }, 300);
    signal.addEventListener("abort", () => {
      clearInterval(relogio);
      reject(new Error("Envio cancelado."));
    });
  });

export default function Example() {
  return <FileUpload onUpload={simular} accept="image/*,.pdf" hint="Fotos ou PDF, até 10 MB cada" />;
}
