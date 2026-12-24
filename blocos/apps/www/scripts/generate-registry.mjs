import { access, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const appDirectory = fileURLToPath(new URL("../", import.meta.url));
const sourceDirectory = "src/registry/blocks";
const previewDefaults = { colSpan: 1, rowSpan: 1, iframe: false, lazy: false };
const items = [];
const imports = [];
const gallery = [];
const homepageImports = [];
const homepageGallery = [];
const lazyPreviews = [];
const names = new Set();

function getPreview(item) {
  const preview = { ...previewDefaults, ...item.meta?.preview };

  if (
    ![1, 2, 3].includes(preview.colSpan) ||
    !Number.isSafeInteger(preview.rowSpan) ||
    preview.rowSpan < 1 ||
    typeof preview.iframe !== "boolean" ||
    typeof preview.lazy !== "boolean" ||
    (preview.mobileHeight !== undefined && (!Number.isSafeInteger(preview.mobileHeight) || preview.mobileHeight < 256))
  ) {
    throw new Error(`${item.name}: invalid meta.preview settings.`);
  }

  return preview;
}

async function writeGenerated(path, content) {
  try {
    if ((await readFile(path, "utf8")) === content) return;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  await writeFile(path, content);
}

// JSON.stringify leaves "<", ">" and U+2028/U+2029 as they are, which is not safe inside generated source code.
function toCodeLiteral(value) {
  return JSON.stringify(value).replace(
    /[<>\u2028\u2029]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

async function findBlocks(parent) {
  const directories = await readdir(join(appDirectory, parent), { withFileTypes: true });
  const found = [];

  for (const directory of directories) {
    if (!directory.isDirectory()) continue;
    const path = posix.join(parent, directory.name);
    let manifest;
    try {
      manifest = await readFile(join(appDirectory, path, "registry-item.json"), "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      found.push(...(await findBlocks(path)));
      continue;
    }
    found.push({ name: directory.name, path, manifest });
  }

  return found;
}

const directories = (await findBlocks(sourceDirectory))
  .map((directory) => {
    const item = JSON.parse(directory.manifest);
    const order = item.meta?.order ?? Number.MAX_SAFE_INTEGER;
    if (!Number.isSafeInteger(order) || order < 0) {
      throw new Error(`${directory.name}: meta.order must be a non-negative safe integer.`);
    }
    return { ...directory, item, order };
  })
  .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name));

for (const directory of directories) {
  const item = directory.item;
  delete item.$schema;
  const component = item.meta?.component;
  const category = item.categories?.[0];

  if (item.name !== directory.name || typeof component !== "string" || !/^[A-Z][\w$]*$/.test(component)) {
    throw new Error(`${directory.name}: name must match its folder and meta.component must name the React export.`);
  }
  if (names.has(item.name)) throw new Error(`${item.name}: block names must be unique across categories.`);
  names.add(item.name);
  if (typeof category !== "string" || !category || category === "all") {
    throw new Error(`${item.name}: specify the gallery category in categories.`);
  }

  const files = [];
  for (const file of item.files ?? []) {
    const localPath = posix.normalize(file.path.replaceAll("\\", "/"));
    if (posix.isAbsolute(localPath) || localPath === ".." || localPath.startsWith("../")) {
      throw new Error(`${item.name}: file paths must stay inside the block folder.`);
    }
    const path = posix.join(directory.path, localPath);
    await access(join(appDirectory, path));
    files.push({ ...file, path });
  }

  const entryFile = files.find((file) => file.path.endsWith(".tsx"));
  if (!entryFile) throw new Error(`${item.name}: list the component entry first in files.`);

  const preview = getPreview(item);
  const examplePath = posix.join(directory.path, "example.tsx");
  let hasExample = false;
  try {
    await access(join(appDirectory, examplePath));
    hasExample = true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const index = items.length;
  const importPath = (hasExample ? examplePath : entryFile.path).replace(/^src\//, "@/").replace(/\.tsx$/, "");
  const binding = hasExample ? `Block${index}` : `{ ${component} as Block${index} }`;
  imports.push(`import ${binding} from ${toCodeLiteral(importPath)};`);
  if (!preview.lazy) {
    homepageImports.push(`import ${binding} from ${toCodeLiteral(importPath)};`);
  } else if (!preview.iframe) {
    const load = hasExample
      ? `import(${toCodeLiteral(importPath)})`
      : `import(${toCodeLiteral(importPath)}).then((module) => ({ default: module.${component} }))`;
    lazyPreviews.push(`  ${toCodeLiteral(item.name)}: lazy(() => ${load}),`);
  }
  homepageGallery.push(`  {
    id: ${toCodeLiteral(item.name)},
    title: ${toCodeLiteral(item.title ?? item.name)},
    category: ${toCodeLiteral(category)},
    colSpan: ${preview.colSpan},
    rowSpan: ${preview.rowSpan},
    preview: <${preview.lazy ? "DeferredBlockPreview" : "BlockPreview"}
      id={${toCodeLiteral(item.name)}}
      title={${toCodeLiteral(item.title ?? item.name)}}
      colSpan={${preview.colSpan}}
      iframe={${preview.iframe}}
      ${preview.lazy ? `rowSpan={${preview.rowSpan}}${preview.mobileHeight === undefined ? "" : ` mobileHeight={${preview.mobileHeight}}`}` : `component={Block${index}}`}
    />,
  },`);
  gallery.push(`  {
    id: ${toCodeLiteral(item.name)},
    title: ${toCodeLiteral(item.title ?? item.name)},
    description: ${toCodeLiteral(item.description ?? "")},
    category: ${toCodeLiteral(category)},
    component: Block${index},
    colSpan: ${preview.colSpan},
    rowSpan: ${preview.rowSpan},
    iframe: ${preview.iframe},
  },`);
  items.push({ ...item, files });
}

// Componentes: os do Blocos entram no registro; os oficiais do shadcn/ui aparecem só no site.
const componentsDirectory = "src/registry/components";
const componentGroups = new Set(["acoes", "formularios", "dados", "conversa", "avisos", "camadas", "navegacao"]);
const componentImports = [];
const componentEntries = [];
const componentPreviews = [];
const manifests = [];

for (const directory of await readdir(join(appDirectory, componentsDirectory), { withFileTypes: true })) {
  if (!directory.isDirectory()) continue;
  const path = posix.join(componentsDirectory, directory.name);
  const manifest = JSON.parse(await readFile(join(appDirectory, path, "component.json"), "utf8"));
  if (manifest.name !== directory.name) throw new Error(`${directory.name}: name must match its folder.`);
  if (!componentGroups.has(manifest.group)) throw new Error(`${manifest.name}: unknown component group.`);
  if (!["shadcn", "blocos"].includes(manifest.origin)) throw new Error(`${manifest.name}: unknown origin.`);
  await access(join(appDirectory, path, "example.tsx"));
  // Básico é uma peça só; composto junta várias. O padrão vem da origem.
  const level = manifest.level ?? (manifest.origin === "shadcn" ? "basico" : "composto");
  if (!["basico", "composto"].includes(level)) throw new Error(`${manifest.name}: unknown level.`);
  const examples = manifest.examples ?? [];
  const exampleFiles = examples.map((example) => `example-${example.name}.tsx`);
  const unlisted = (await readdir(join(appDirectory, path))).filter(
    (file) => file.startsWith("example-") && !exampleFiles.includes(file),
  );
  if (unlisted.length > 0) throw new Error(`${manifest.name}: list ${unlisted.join(", ")} in component.json.`);
  for (const file of exampleFiles) await access(join(appDirectory, path, file));
  manifests.push({ ...manifest, level, examples, path });
}

manifests.sort((left, right) => left.order - right.order || left.name.localeCompare(right.name));

for (const [index, manifest] of manifests.entries()) {
  if (manifest.origin === "blocos") {
    if (names.has(manifest.name)) throw new Error(`${manifest.name}: block and component names must be unique.`);
    names.add(manifest.name);
    const files = [];
    for (const file of manifest.files) {
      const filePath = posix.join(manifest.path, file.path);
      await access(join(appDirectory, filePath));
      files.push({ ...file, path: filePath });
    }
    items.push({
      name: manifest.name,
      type: "registry:component",
      title: manifest.title,
      description: manifest.description,
      categories: ["components"],
      dependencies: manifest.dependencies,
      registryDependencies: manifest.registryDependencies,
      files,
      meta: { component: manifest.component },
    });
  }

  const importPath = `${manifest.path}/example`.replace(/^src\//, "@/");
  componentImports.push(`import Component${index} from ${toCodeLiteral(importPath)};`);
  const exampleEntries = manifest.examples.map((example, position) => {
    const local = `Component${index}Example${position}`;
    const source = `${manifest.path}/example-${example.name}`.replace(/^src\//, "@/");
    componentImports.push(`import ${local} from ${toCodeLiteral(source)};`);
    return `{ id: ${toCodeLiteral(example.name)}, title: ${toCodeLiteral(example.title)}, component: ${local} }`;
  });
  componentPreviews.push(`  ${toCodeLiteral(manifest.name)}: lazy(() => import(${toCodeLiteral(importPath)})),`);
  componentEntries.push(`  {
    id: ${toCodeLiteral(manifest.name)},
    title: ${toCodeLiteral(manifest.title)},
    english: ${toCodeLiteral(manifest.english)},
    description: ${toCodeLiteral(manifest.description)},
    when: ${toCodeLiteral(manifest.when)},
    group: ${toCodeLiteral(manifest.group)},
    origin: ${toCodeLiteral(manifest.origin)},
    width: ${manifest.width === 2 ? 2 : 1},
    level: ${toCodeLiteral(manifest.level)},
    component: Component${index},
    examples: [${exampleEntries.join(", ")}],
  },`);
}

await writeGenerated(
  join(appDirectory, "src/features/components/catalog.ts"),
  `// Generated by scripts/generate-registry.mjs. Do not edit manually.
import type { CatalogComponent } from "@/features/components/types";
${componentImports.join("\n")}

export const components = [
${componentEntries.join("\n")}
] satisfies CatalogComponent[];
`,
);

await writeGenerated(
  join(appDirectory, "src/features/components/lazy-component-previews.tsx"),
  `// Generated by scripts/generate-registry.mjs. Do not edit manually.
"use client";

import { lazy, type ComponentType } from "react";

export const componentPreviews: Record<string, ComponentType> = {
${componentPreviews.join("\n")}
};
`,
);

const registry = `${JSON.stringify(
  {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "blocos",
    homepage: "https://host-blocos.vercel.app",
    items,
  },
  null,
  2,
)}\n`;

await writeGenerated(join(appDirectory, "registry.json"), registry);
await mkdir(join(appDirectory, "public/r"), { recursive: true });
await writeGenerated(join(appDirectory, "public/r/registry.json"), registry);

await writeGenerated(
  join(appDirectory, "src/features/gallery/catalog.ts"),
  `// Generated by scripts/generate-registry.mjs. Do not edit manually.
import type { GalleryBlock } from "@/features/gallery/types";
${imports.join("\n")}

export const blocks = [
${gallery.join("\n")}
] satisfies GalleryBlock[];
`,
);

await writeGenerated(
  join(appDirectory, "src/features/gallery/homepage-catalog.tsx"),
  `// Generated by scripts/generate-registry.mjs. Do not edit manually.
import type { ReactNode } from "react";
import { BlockPreview } from "@/features/gallery/block-preview";
import { DeferredBlockPreview } from "@/features/gallery/deferred-block-preview";
import type { GalleryBlock } from "@/features/gallery/types";
${homepageImports.join("\n")}

export const homepageBlocks = [
${homepageGallery.join("\n")}
] satisfies (Pick<GalleryBlock, "id" | "title" | "category" | "colSpan" | "rowSpan"> & { preview: ReactNode })[];
`,
);

await writeGenerated(
  join(appDirectory, "src/features/gallery/lazy-preview-components.tsx"),
  `// Generated by scripts/generate-registry.mjs. Do not edit manually.
"use client";

import { lazy, type ComponentType } from "react";

export const previewComponents: Record<string, ComponentType> = {
${lazyPreviews.join("\n")}
};
`,
);
