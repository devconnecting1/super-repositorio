// Fotos dos imóveis no Supabase Storage (bucket e regras na migração). O navegador reduz antes de enviar.

export const PHOTOS_BUCKET = "fotos";
export const MAX_PHOTOS = 30;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const LONG_SIDE = 1600;

export interface Photo {
  id: string;
  url: string;
}

/** A capa e quantas fotos cada imóvel tem. */
export type Covers = Record<string, { url: string; count: number }>;

/**
 * Reduz a foto para até 1600 px e grava em JPEG. Regravar também tira os dados escondidos da câmera,
 * como o lugar onde a foto foi tirada. null quando o navegador não abre o arquivo.
 */
export async function shrinkPhoto(file: File): Promise<Blob | null> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!image) return null;

  const scale = Math.min(1, LONG_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;

  // Fundo branco: PNG transparente ficaria preto em JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
}
