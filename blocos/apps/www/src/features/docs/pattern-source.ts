import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { site } from "@/lib/site";

/** O código de um padrão com os endereços do seu projeto, e o comando que instala o que ele usa. */
export async function getPatternSource(file: string) {
  const source = await readFile(join(process.cwd(), "src/registry/patterns", `${file}.tsx`), "utf8");
  const official = [...source.matchAll(/["']@blocos\/blocks-ui\/components\/([\w-]+)["']/g)].map((match) => match[1]!);
  const own = [...source.matchAll(/["']@\/registry\/components\/([\w-]+)\//g)].map((match) => match[1]!);
  const components = new Set(await readdir(join(process.cwd(), "src/registry/components")));
  const names = [
    ...new Set(official),
    ...[...new Set(own)].filter((name) => components.has(name)).map((name) => `${site.url}/r/${name}.json`),
  ];

  return {
    code: source
      .replace(/(["'])@blocos\/blocks-ui\/components\//g, "$1@/components/ui/")
      .replace(/(["'])@\/registry\/components\/[\w-]+\/([\w-]+)\1/g, "$1@/components/blocos/$2$1"),
    install: `pnpm dlx shadcn@latest add ${names.join(" ")}`,
  };
}
