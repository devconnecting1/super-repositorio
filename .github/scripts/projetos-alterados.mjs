// Lista os projetos (pastas com package.json) que mudaram, para o workflow conferir só esses.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";

const pastas = readdirSync(".", { withFileTypes: true })
  .filter((item) => item.isDirectory() && !item.name.startsWith(".") && existsSync(`${item.name}/package.json`))
  .map((item) => item.name)
  .sort();

/** Arquivos alterados desde a base, ou null quando não dá para saber (aí confere tudo). */
function alterados(base) {
  if (!base || /^0+$/.test(base)) return null;
  try {
    return execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], { encoding: "utf8" }).split("\n");
  } catch {
    return null;
  }
}

const arquivos = alterados(process.env.BASE);
const conferirTudo =
  arquivos === null ||
  arquivos.some((arquivo) => arquivo === ".github/workflows/projetos.yml" || arquivo.startsWith(".github/scripts/"));

const projetos = pastas
  .filter((pasta) => conferirTudo || arquivos.some((arquivo) => arquivo.startsWith(`${pasta}/`)))
  .map((pasta) => {
    const pacote = JSON.parse(readFileSync(`${pasta}/package.json`, "utf8"));
    const pnpm = existsSync(`${pasta}/pnpm-lock.yaml`);
    const travado = pnpm || existsSync(`${pasta}/package-lock.json`);
    const scripts = ["lint", "format:check", "check", "typecheck", "test", "build"].filter((nome) => pacote.scripts?.[nome]);

    return {
      pasta,
      gerenciador: pnpm ? "pnpm" : "npm",
      versaoDoPnpm: pacote.packageManager ? "" : "11",
      trava: travado ? `${pasta}/${pnpm ? "pnpm-lock.yaml" : "package-lock.json"}` : "",
      cache: travado ? (pnpm ? "pnpm" : "npm") : "",
      instalar: pnpm ? "pnpm install --frozen-lockfile" : travado ? "npm ci" : "npm install",
      node: /^(\d+)\.x$/.exec(pacote.engines?.node ?? "")?.[1] ?? "26",
      // "check" costuma repetir lint e formatação; só roda quando não existe "format:check".
      scripts: scripts.filter((nome) => nome !== "check" || !scripts.includes("format:check")),
    };
  });

console.log(JSON.stringify(projetos, null, 2));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `projetos=${JSON.stringify(projetos)}\n`);
