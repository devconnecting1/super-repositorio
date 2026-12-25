/**
 * Guarda o convite de instalação do navegador. Ele chega uma vez só, às vezes antes de a página
 * terminar de carregar, então este script roda no <head> e o menu "Instalar o app" usa depois.
 */
export function InstallBootScript() {
  const code = `
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      window.sigraInstall = event;
    });
    window.addEventListener("appinstalled", function () {
      window.sigraInstall = undefined;
      window.sigraInstalled = true;
      window.dispatchEvent(new Event("sigra-installed"));
    });
  `;

  /* biome-ignore lint/security/noDangerouslySetInnerHtml: precisa rodar antes de o React assumir a página */
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
