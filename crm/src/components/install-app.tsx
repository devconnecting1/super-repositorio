"use client";

import { useState, useSyncExternalStore } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** O convite que o Chrome, o Edge e o Samsung Internet entregam (ver scripts/install-boot.tsx). */
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

declare global {
  interface Window {
    sigraInstall?: InstallPrompt;
    sigraInstalled?: boolean;
  }
}

function subscribe(onChange: () => void) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  standalone.addEventListener("change", onChange);
  window.addEventListener("sigra-installed", onChange);
  return () => {
    standalone.removeEventListener("change", onChange);
    window.removeEventListener("sigra-installed", onChange);
  };
}

/** Já aberto como app (o `standalone` do navigator é o do iPhone) ou acabado de instalar. */
function isInstalled() {
  return (
    window.sigraInstalled === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** O iPad se apresenta como Mac; o toque é o que separa os dois. */
function isApple() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/**
 * `canInstall` esconde o item de menu quando o SIGRA já está aberto como app. `install` abre o convite do
 * navegador; onde ele não existe (iPhone, por exemplo), mostra o passo a passo.
 */
export function useInstallApp() {
  const canInstall = useSyncExternalStore(
    subscribe,
    () => !isInstalled(),
    () => false,
  );
  const [helpOpen, setHelpOpen] = useState(false);

  async function install() {
    const invite = window.sigraInstall;
    if (!invite) return setHelpOpen(true);
    // Cada convite serve uma vez.
    window.sigraInstall = undefined;
    try {
      await invite.prompt();
    } catch {
      setHelpOpen(true);
    }
  }

  return { canInstall, install, helpOpen, setHelpOpen };
}

/** O passo a passo para quem precisa colocar o app na tela inicial pelo menu do navegador. */
export function InstallHelp({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  // Só é lido com a janela aberta, que só abre no navegador.
  const apple = open && isApple();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Instalar o SIGRA</DialogTitle>
          <DialogDescription>Ele ganha um ícone na tela inicial e abre como app.</DialogDescription>
        </DialogHeader>
        <ol className="list-decimal space-y-2 pl-5">
          {apple ? (
            <>
              <li>Toque em Compartilhar, o quadrado com a seta para cima.</li>
              <li>Escolha “Adicionar à Tela de Início”.</li>
              <li>Toque em “Adicionar” e abra o SIGRA pelo ícone novo.</li>
            </>
          ) : (
            <>
              <li>Abra o menu do navegador, os três pontinhos.</li>
              <li>Escolha “Instalar app” ou “Adicionar à tela inicial”.</li>
              <li>Confirme e abra o SIGRA pelo ícone novo.</li>
            </>
          )}
        </ol>
      </DialogContent>
    </Dialog>
  );
}
