import { readFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";

import { site } from "@/lib/site";

type RegistryItem = {
  files: { path: string; target: string }[];
  meta: { component: string };
};

export async function getInstallation(id: string) {
  const item: RegistryItem = JSON.parse(await readFile(join(process.cwd(), "public/r", `${id}.json`), "utf8"));
  const entry = item.files.find((file) => file.target.endsWith(".tsx"));
  if (!entry) throw new Error(`${id}: missing component entry.`);
  const importPath = entry.target.replace(/^@components\//, "@/components/").replace(/\.tsx$/, "");
  let usage = `import { ${item.meta.component} } from "${importPath}";\n\nexport default function Example() {\n  return <${item.meta.component} />;\n}`;

  try {
    const example = await readFile(join(process.cwd(), dirname(entry.path), "example.tsx"), "utf8");
    const localImport = `./${posix.basename(entry.path, ".tsx")}`;
    usage = example
      .replace(/(["'])@blocos\/blocks-ui\/components\//g, "$1@/components/ui/")
      .replace(/(["'])(\.\/[^"']+)\1/g, (match, quote: string, path: string) =>
        path === localImport ? `${quote}${importPath}${quote}` : match,
      );
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }

  return {
    registryItem: `${site.url}/r/${id}.json`,
    registryUrl: `/r/${id}.json`,
    usage,
  };
}

/** Componentes do shadcn/ui usados por um exemplo, na ordem em que aparecem. */
function importedComponents(source: string) {
  return [
    ...new Set([...source.matchAll(/["']@blocos\/blocks-ui\/components\/([\w-]+)["']/g)].map((match) => match[1])),
  ];
}

async function readExample(id: string, name = "example") {
  return readFile(join(process.cwd(), "src/registry/components", id, `${name}.tsx`), "utf8");
}

/** O código de um exemplo extra, com os endereços que ele teria no seu projeto. */
export async function getExampleSource(id: string, example: string) {
  const source = await readExample(id, `example-${example}`);
  return source
    .replace(/(["'])@blocos\/blocks-ui\/components\//g, "$1@/components/ui/")
    .replace(/(["'])\.\/([\w-]+)\1/g, "$1@/components/blocos/$2$1");
}

/** Instalação de um componente oficial: o exemplo é o próprio código de uso. */
export async function getOfficialInstallation(id: string) {
  const example = await readExample(id);
  const names = [...new Set([id, ...importedComponents(example)])];

  return {
    registryItem: names.join(" "),
    usage: example.replace(/(["'])@blocos\/blocks-ui\/components\//g, "$1@/components/ui/"),
  };
}

/** Componentes que o exemplo usa além dos que o próprio bloco já instala. */
export async function getExampleExtras(id: string, example = "example") {
  const [source, manifest] = await Promise.all([
    readExample(id, example),
    readFile(join(process.cwd(), "src/registry/components", id, "component.json"), "utf8"),
  ]);
  const { registryDependencies = [] }: { registryDependencies?: string[] } = JSON.parse(manifest);
  return importedComponents(source).filter((name) => !registryDependencies.includes(name));
}
