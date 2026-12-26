// Avisa o servidor do que quebrou no navegador. Não grava tela, não lê campos e nunca quebra a página.
import { type BrowserReport, isNoise, RELEASE, REPORT_PATH, TRAIL_MAX } from "@/lib/errors";

/** Por carregamento da página: cada problema uma vez, e no máximo estes. */
const MAX_PER_PAGE = 8;
const sent = new Set<string>();
const trail: string[] = [];

export function trackScreen(url: string) {
  trail.push(new URL(url, window.location.origin).pathname.slice(0, 200));
  if (trail.length > TRAIL_MAX) trail.shift();
}

export function reportBrowserError(error: unknown, kind: BrowserReport["kind"]) {
  try {
    const thrown = error instanceof Error ? error : new Error(String(error));
    // Com "digest", o erro veio do servidor, que já guardou.
    if ("digest" in thrown && thrown.digest) return;
    if (isNoise(thrown.name, thrown.message)) return;

    const key = `${thrown.name}: ${thrown.message}`;
    if (sent.has(key) || sent.size >= MAX_PER_PAGE) return;
    sent.add(key);

    const report: BrowserReport = {
      kind,
      name: thrown.name.slice(0, 200),
      message: thrown.message.slice(0, 1000),
      stack: (thrown.stack ?? "").slice(0, 4000),
      path: window.location.pathname.slice(0, 500),
      trail: [...trail],
      release: RELEASE,
    };
    void fetch(REPORT_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(report),
      // Vale mesmo se a pessoa sair da página logo em seguida.
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    return;
  }
}

export function startErrorReporting() {
  trackScreen(window.location.href);
  window.addEventListener("error", (event) => reportBrowserError(event.error ?? event.message, "janela"));
  window.addEventListener("unhandledrejection", (event) => reportBrowserError(event.reason, "promessa"));
}
