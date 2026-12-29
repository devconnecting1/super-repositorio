// Os avisos fixos do topo não podem passar por cima de janelas, painéis e menus. Roda no CI: npm test.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

/** As camadas (z-40, z-[60]) das classes que aparecem no trecho. */
const layers = (source) => [...source.matchAll(/(?<![\w-])z-\[?(\d+)\]?/g)].map((match) => Number(match[1]));

const BARS = ["admin-bar", "presentation-bar"];
const OVERLAYS = ["dialog", "alert-dialog", "sheet", "drawer"];

test("os avisos do topo ficam abaixo do fundo das janelas", async () => {
  const overlays = await Promise.all(OVERLAYS.map((name) => read(`components/ui/${name}.tsx`)));
  const lowestOverlay = Math.min(...overlays.flatMap(layers));

  for (const name of BARS) {
    const [layer, ...others] = layers(await read(`app/(main)/dashboard/_components/${name}.tsx`));
    assert.equal(others.length, 0, `${name}: mais de uma camada`);
    assert.ok(layer < lowestOverlay, `${name} está na camada ${layer}, as janelas na ${lowestOverlay}`);
  }
});
