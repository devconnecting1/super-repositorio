import { copyFile } from "node:fs/promises";

// O Next.js gera a imagem de metadados durante a exportação estática.
// Publica o mesmo PNG com um nome fixo para download direto.
await copyFile(new URL("../out/opengraph-image", import.meta.url), new URL("../out/og-image.png", import.meta.url));
