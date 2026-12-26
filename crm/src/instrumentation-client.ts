// Roda no navegador antes da página ficar de pé: passa a avisar o que quebrar.
import { startErrorReporting, trackScreen } from "@/lib/report-error.client";

startErrorReporting();

export function onRouterTransitionStart(url: string) {
  trackScreen(url);
}
