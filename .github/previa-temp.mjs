// Fotografa as páginas em largura de celular pelo protocolo do Chrome. Ramo temporário.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const base = "http://localhost:3000";
const out = new URL("../previa/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const chrome = spawn("google-chrome", [
  "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars",
  "--remote-debugging-port=9222", "--user-data-dir=/tmp/chrome-previa", "about:blank",
]);
let page;
for (let i = 0; i < 100 && !page; i++) {
  await sleep(200);
  try {
    page = (await (await fetch("http://127.0.0.1:9222/json/list")).json()).find((t) => t.type === "page");
  } catch {}
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener("open", resolve, { once: true }));
let id = 0;
const pending = new Map();
const problems = [];
ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id) pending.get(message.id)?.(message);
  else if (message.method === "Runtime.exceptionThrown") problems.push(message.params.exceptionDetails.text);
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const next = ++id;
    pending.set(next, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: next, method, params }));
  });
const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
for (const [name, path] of [["privacidade", "/privacidade"], ["termos", "/termos"], ["inicio", "/"], ["cadastro", "/auth/v2/register"]]) {
  await send("Page.navigate", { url: base + path });
  await sleep(4000);
  const { cssContentSize } = await send("Page.getLayoutMetrics");
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: 390, height: cssContentSize.height, scale: 1 },
  });
  writeFileSync(`${out}${name}.png`, Buffer.from(shot.data, "base64"));
  console.log(name, "altura", cssContentSize.height, "largura da página", await run("document.documentElement.scrollWidth"));
  console.log(name, "links", await run("JSON.stringify([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))"));
}
console.log("erros", JSON.stringify(problems));
ws.close();
chrome.kill();
