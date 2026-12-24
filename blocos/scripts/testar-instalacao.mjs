// Instala todos os blocos e componentes num projeto novo, como uma pessoa faria, e compila esse projeto.
// Uso: node scripts/testar-instalacao.mjs <endereço do registro>
// Precisa de internet: o projeto novo e os componentes base vêm do shadcn/ui e do npm.
import { execFileSync } from "node:child_process";
import { appendFile, mkdir, mkdtemp, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const pastaDosBlocos = fileURLToPath(new URL("../apps/www/src/registry/blocks/", import.meta.url));
const pastaDosComponentes = fileURLToPath(new URL("../apps/www/src/registry/components/", import.meta.url));
const pastaDosPadroes = fileURLToPath(new URL("../apps/www/src/registry/patterns/", import.meta.url));

/** Mostra o erro como anotação no GitHub Actions. */
function anotar(tipo, titulo, mensagem) {
  const texto = mensagem.replaceAll("%", "%25").replaceAll("\r", "").replaceAll("\n", "%0A");
  console.log(`::${tipo} title=${titulo}::${texto}`);
}

function rodar(comando, argumentos, pasta) {
  console.log(`$ ${comando} ${argumentos.join(" ")}`);
  try {
    const saida = execFileSync(comando, argumentos, {
      cwd: pasta,
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1" },
    });
    console.log(saida);
  } catch (error) {
    const saida = `${error.stdout ?? ""}\n${error.stderr ?? ""}`.trim();
    console.log(saida);
    throw new Error(saida.split("\n").slice(-25).join("\n") || error.message);
  }
}

async function baixar(endereco) {
  const resposta = await fetch(endereco);
  if (!resposta.ok) throw new Error(`${endereco} respondeu ${resposta.status}`);
  return resposta.json();
}

/** Onde o shadcn grava o arquivo, a partir da pasta do código do projeto novo. */
export function destino(arquivo) {
  return (arquivo.target ?? `@components/blocos/${posix.basename(arquivo.path)}`).replace(
    /^@components\//,
    "components/",
  );
}

async function lerExemplo(nome) {
  const categorias = await readdir(pastaDosBlocos);
  const pastas = [...categorias.map((categoria) => join(pastaDosBlocos, categoria)), pastaDosComponentes];
  for (const pasta of pastas) {
    try {
      return await readFile(join(pasta, nome, "example.tsx"), "utf8");
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
  }
  return null;
}

const importar = (arquivo) => `@/${destino(arquivo).replace(/\.tsx?$/, "")}`;

/** Aponta um exemplo do site para os arquivos instalados. `item` é o do registro, quando é do Blocos. */
function apontarParaOProjeto(codigo, item) {
  return codigo
    .replace(/(["'])\.\/([\w-]+)\1/g, (trecho, aspas, modulo) => {
      const arquivo = item?.files.find((file) => posix.basename(file.path).replace(/\.tsx?$/, "") === modulo);
      return arquivo ? `${aspas}${importar(arquivo)}${aspas}` : trecho;
    })
    .replace(/(["'])@\/registry\/components\/[\w-]+\/([\w-]+)\1/g, "$1@/components/blocos/$2$1")
    .replace(/(["'])@blocos\/blocks-ui\/components\//g, "$1@/components/ui/")
    .replace(/(["'])@blocos\/blocks-ui\/(lib|hooks)\//g, "$1@/$2/");
}

/** O mesmo código da aba "Uso" do site: o exemplo do bloco, apontando para os arquivos instalados. */
export async function codigoDeUso(item) {
  const exemplo = await lerExemplo(item.name);

  if (exemplo === null) {
    const nome = item.meta.component;
    return `import { ${nome} } from "${importar(item.files[0])}";\n\nexport default function Exemplo() {\n  return <${nome} />;\n}\n`;
  }

  return apontarParaOProjeto(exemplo, item);
}

const componentesImportados = (codigo) =>
  [...codigo.matchAll(/["']@blocos\/blocks-ui\/components\/([\w-]+)["']/g)].map((achado) => achado[1]);

/** Componentes oficiais mostrados no site: o nome de cada um e os que os exemplos e padrões importam. */
export async function componentesOficiais() {
  const proprios = [];
  const importados = new Set();

  for (const nome of await readdir(pastaDosComponentes)) {
    const manifesto = JSON.parse(await readFile(join(pastaDosComponentes, nome, "component.json"), "utf8"));
    const extras = (manifesto.examples ?? []).map((exemplo) => `example-${exemplo.name}.tsx`);
    for (const arquivo of ["example.tsx", ...extras]) {
      const codigo = await readFile(join(pastaDosComponentes, nome, arquivo), "utf8");
      componentesImportados(codigo).forEach((componente) => importados.add(componente));
      if (arquivo === "example.tsx" && manifesto.origin === "shadcn") {
        importados.add(nome);
        proprios.push({ name: nome, uso: apontarParaOProjeto(codigo) });
      }
    }
  }
  for (const arquivo of await readdir(pastaDosPadroes)) {
    const codigo = await readFile(join(pastaDosPadroes, arquivo), "utf8");
    componentesImportados(codigo).forEach((componente) => importados.add(componente));
  }

  return { exemplos: proprios, nomes: [...importados].sort() };
}

/**
 * Os outros exemplos de cada componente e os padrões de tela, também compilados no projeto novo.
 * Ficam de fora os que usam uma peça do Blocos que o registro testado ainda não tem.
 */
export async function exemplosExtras(itens) {
  const porNome = new Map(itens.map((item) => [item.name, item]));
  const paginas = [];

  for (const nome of await readdir(pastaDosComponentes)) {
    const manifesto = JSON.parse(await readFile(join(pastaDosComponentes, nome, "component.json"), "utf8"));
    const item = porNome.get(nome);
    if (manifesto.origin === "blocos" && !item) continue;
    for (const exemplo of manifesto.examples ?? []) {
      const codigo = await readFile(join(pastaDosComponentes, nome, `example-${exemplo.name}.tsx`), "utf8");
      paginas.push({ name: `${nome}--${exemplo.name}`, uso: apontarParaOProjeto(codigo, item) });
    }
  }

  for (const arquivo of await readdir(pastaDosPadroes)) {
    const codigo = await readFile(join(pastaDosPadroes, arquivo), "utf8");
    const usados = [...codigo.matchAll(/["']@\/registry\/components\/([\w-]+)\//g)].map((achado) => achado[1]);
    if (usados.some((nome) => !porNome.has(nome))) continue;
    paginas.push({ name: `padrao--${arquivo.replace(/\.tsx$/, "")}`, uso: apontarParaOProjeto(codigo) });
  }

  return paginas;
}

/**
 * O que um item importa e não declarou. O build do projeto novo não pega isso, porque outro item pode
 * ter instalado a mesma coisa antes.
 */
export function dependenciasFaltando(item) {
  const pacotes = new Set((item.dependencies ?? []).map((nome) => nome.replace(/(.)@[^@/]*$/, "$1")));
  const registros = new Set((item.registryDependencies ?? []).map((nome) => posix.basename(nome, ".json")));
  const doProjeto = new Set(["react", "react-dom", "next"]);
  const faltando = new Set();

  for (const arquivo of item.files) {
    for (const [, origem] of (arquivo.content ?? "").matchAll(/(?:\bfrom\s+|\bimport\s*\(?\s*)["']([^"']+)["']/g)) {
      if (origem.startsWith(".") || origem.startsWith("@/components/blocos/") || origem === "@/lib/utils") continue;
      const oficial = origem.match(/^@\/components\/ui\/([\w-]+)$/)?.[1];
      if (oficial) {
        if (!registros.has(oficial)) faltando.add(`componente ${oficial}`);
        continue;
      }
      if (origem.startsWith("@/")) {
        faltando.add(`caminho ${origem}`);
        continue;
      }
      const pacote = origem
        .split("/")
        .slice(0, origem.startsWith("@") ? 2 : 1)
        .join("/");
      if (!doProjeto.has(pacote) && !pacotes.has(pacote)) faltando.add(`pacote ${pacote}`);
    }
  }

  return [...faltando];
}

/** Uma página por bloco ou componente: o build confere os tipos e desenha cada uma. */
export async function escreverPaginas(raiz, itens) {
  await mkdir(join(raiz, "demos"), { recursive: true });
  for (const item of itens) {
    await writeFile(join(raiz, "demos", `${item.name}.tsx`), item.uso ?? (await codigoDeUso(item)));
    const pagina = join(raiz, "app", "blocos", item.name);
    await mkdir(pagina, { recursive: true });
    await writeFile(
      join(pagina, "page.tsx"),
      `import Exemplo from "@/demos/${item.name}";\n\nexport default function Pagina() {\n  return <Exemplo />;\n}\n`,
    );
  }
}

async function existe(caminho) {
  return stat(caminho).then(
    () => true,
    () => false,
  );
}

async function testar(registro) {
  const indice = await baixar(`${registro}/r/registry.json`);
  const itens = await Promise.all(indice.items.map(({ name }) => baixar(`${registro}/r/${name}.json`)));
  const falhas = [];

  // Os componentes base devem vir pelo nome (shadcn/ui oficial), nunca do registro de outra pessoa.
  for (const item of itens) {
    for (const dependencia of item.registryDependencies ?? []) {
      if (/^(https?:|@)/.test(dependencia) && !dependencia.startsWith(`${registro}/`)) {
        falhas.push(item.name);
        anotar("error", `Registro de fora no ${item.name}`, dependencia);
      }
    }
  }

  // Antes de instalar: cada item precisa declarar tudo o que importa.
  for (const item of itens) {
    const faltando = dependenciasFaltando(item);
    if (faltando.length > 0) {
      falhas.push(item.name);
      anotar("error", `Dependência não declarada no ${item.name}`, faltando.join(", "));
    }
  }

  const base = await mkdtemp(join(tmpdir(), "blocos-"));
  const shadcn = ["dlx", "shadcn@latest"];
  rodar(
    "pnpm",
    [...shadcn, "init", "-t", "next", "-b", "base", "-p", "nova", "-n", "teste", "--no-monorepo", "-y"],
    base,
  );
  const projeto = join(base, "teste");
  const raiz = (await existe(join(projeto, "src", "app"))) ? join(projeto, "src") : projeto;

  // Tudo de uma vez, que é rápido; se falhar, um por um para saber qual bloco quebrou.
  const endereco = (item) => `${registro}/r/${item.name}.json`;
  const adicionar = (lista) => rodar("pnpm", [...shadcn, "add", ...lista, "-y", "--overwrite"], projeto);
  try {
    adicionar(itens.map(endereco));
  } catch {
    for (const item of itens) {
      try {
        adicionar([endereco(item)]);
      } catch (error) {
        falhas.push(item.name);
        anotar("error", `Instalação do ${item.name}`, error.message);
      }
    }
  }

  const instalados = [];
  for (const item of itens) {
    const faltando = [];
    for (const arquivo of item.files) {
      if (!(await existe(join(raiz, destino(arquivo))))) faltando.push(destino(arquivo));
    }
    if (faltando.length === 0) {
      instalados.push(item);
    } else {
      falhas.push(item.name);
      anotar("error", `Arquivos do ${item.name} não criados`, faltando.join(", "));
    }
  }

  // Os componentes oficiais vêm do shadcn/ui, pelo mesmo comando que o site mostra.
  const oficiaisDoSite = await componentesOficiais();
  try {
    adicionar(oficiaisDoSite.nomes);
  } catch (error) {
    falhas.push("componentes do shadcn/ui");
    anotar("error", "Instalação dos componentes do shadcn/ui", error.message);
  }

  // Instalação pelo nome, como o README ensina.
  const caminhoDaConfiguracao = join(projeto, "components.json");
  const configuracao = JSON.parse(await readFile(caminhoDaConfiguracao, "utf8"));
  configuracao.registries = { ...configuracao.registries, "@blocos": `${registro}/r/{name}.json` };
  await writeFile(caminhoDaConfiguracao, `${JSON.stringify(configuracao, null, 2)}\n`);
  try {
    rodar("pnpm", [...shadcn, "add", `@blocos/${itens[0].name}`, "-y", "--overwrite"], projeto);
  } catch (error) {
    falhas.push("@blocos");
    anotar("error", "Instalação pelo nome (@blocos)", error.message);
  }

  const extras = await exemplosExtras(instalados);
  await escreverPaginas(raiz, [...instalados, ...oficiaisDoSite.exemplos, ...extras]);
  try {
    rodar("pnpm", ["build"], projeto);
  } catch (error) {
    falhas.push("build");
    anotar("error", "Build do projeto com os blocos", error.message);
  }

  const oficiais = [...new Set(itens.flatMap((item) => item.registryDependencies ?? []))].sort();
  const doNpm = [...new Set(itens.flatMap((item) => item.dependencies ?? []))].sort();
  const resumo = [
    `Registro testado: ${registro}`,
    `Blocos e componentes instalados: ${instalados.length} de ${itens.length}`,
    `Exemplos oficiais compilados: ${oficiaisDoSite.exemplos.length}`,
    `Outros exemplos e padrões compilados: ${extras.length}`,
    `Componentes do shadcn/ui oficial: ${oficiais.join(", ")}`,
    `Bibliotecas do npm: ${doNpm.join(", ")}`,
  ].join("\n");
  console.log(resumo);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${resumo}\n`);

  if (falhas.length > 0) {
    anotar("error", "Teste de instalação falhou", `${falhas.join(", ")}\n${resumo}`);
    process.exitCode = 1;
    return;
  }
  anotar("notice", "Teste de instalação passou", resumo);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const registro = (process.argv[2] ?? "").replace(/\/$/, "");
  if (!registro) throw new Error("Informe o endereço do registro.");
  await testar(registro).catch((error) => {
    anotar("error", "Teste de instalação parou", error.message);
    process.exitCode = 1;
  });
}
