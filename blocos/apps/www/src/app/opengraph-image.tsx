import { createSocialImage } from "@/lib/social-image";

export const dynamic = "force-static";
export const alt =
  "Blocos - blocos de interface para shadcn/ui, com cartões de receita, meta e fontes de renda.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createSocialImage();
}
