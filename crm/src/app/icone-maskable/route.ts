import { createAppIcon } from "@/lib/app-icon";

export const dynamic = "force-static";

/** O ícone que o Android recorta em círculo ou em outra forma: o símbolo fica menor, dentro da área segura. */
export function GET() {
  return createAppIcon(512, 0.6);
}
