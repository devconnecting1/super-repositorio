// Acusa comando de instalação escrito em texto corrido: no site, comando só aparece no cartão de comando.
// Uso: node scripts/conferir-comandos.mjs (depois do pnpm build, para conferir também as páginas geradas)
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../apps/www/", import.meta.url));
/** O único arquivo que pode escrever um comando. */
const permitido = "src/features/installation/commands.ts";
const comando = /shadcn@|\bnpx\s|\bbunx\b|\b(pnpm|yarn)\s+(dlx|add)\b|\bbun\s+add\b|\bnpm\s+(install|i)\s/;

async function arquivos(pasta, extensoes) {
  const itens = await readdir(pasta, { recursive: true, withFileTypes: true });
  return itens
    .filter((item) => item.isFile() && extensoes.some((extensao) => item.name.endsWith(extensao)))
    .map((item) => join(item.parentPath, item.name));
}

/** Comentários, scripts, estilos, blocos de código e marcas: tudo o que não é texto lido na página. */
const marcas = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<pre\b[\s\S]*?<\/pre>|<[^>]+>/g;

/** O texto que se lê na página, sem o que está em blocos de código. */
export function textoCorrido(html) {
  return html.split(marcas).join(" ");
}

const achados = [];

for (const arquivo of await arquivos(join(raiz, "src"), [".ts", ".tsx"])) {
  const nome = relative(raiz, arquivo).replaceAll("\\", "/");
  if (nome === permitido) continue;
  const linhas = (await readFile(arquivo, "utf8")).split("\n");
  for (const [indice, linha] of linhas.entries()) {
    if (comando.test(linha)) achados.push(`${nome}:${indice + 1}: ${linha.trim()}`);
  }
}

const paginas = await arquivos(join(raiz, "out"), [".html"]).catch(() => []);
if (paginas.length === 0) {
  console.error("Nenhuma página gerada em apps/www/out: rode pnpm build antes.");
  process.exit(1);
}
for (const arquivo of paginas) {
  const texto = textoCorrido(await readFile(arquivo, "utf8"));
  const achado = comando.exec(texto);
  if (achado) {
    const trecho = texto.slice(Math.max(0, achado.index - 40), achado.index + 60).replace(/\s+/g, " ");
    achados.push(`out/${relative(join(raiz, "out"), arquivo)}: …${trecho.trim()}…`);
  }
}

if (achados.length > 0) {
  for (const achado of achados) console.log(`::error title=Comando em texto corrido::${achado.replaceAll("%", "%25")}`);
  console.error(`\n${achados.length} comando(s) fora do cartão. Use o CommandCard (features/installation).`);
  process.exit(1);
}
console.log(`Comandos só no cartão: ${paginas.length} páginas conferidas.`);
