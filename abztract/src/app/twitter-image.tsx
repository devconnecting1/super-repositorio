import { createSocialImage } from "./_lib/social-image";

export const dynamic = "force-static";
export const alt = "Abztract: um símbolo branco sobre uma grade de 24 formas abstratas e geométricas.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return createSocialImage();
}
