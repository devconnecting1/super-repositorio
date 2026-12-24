import Link from "next/link";

import { siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

const DOCUMENTS = [
  { href: "/precos", label: "Planos e preços" },
  { href: "/privacidade", label: "Política de Privacidade" },
  { href: "/termos", label: "Termos de Uso" },
];

export function Footer() {
  return (
    <footer className="text-muted-foreground flex flex-col gap-3 text-sm">
      <nav aria-label="Planos e documentos">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {DOCUMENTS.map((document) => (
            <li key={document.href}>
              <Link
                className="decoration-border hover:decoration-foreground inline-block py-1 underline underline-offset-4 transition-colors"
                href={document.href}
                prefetch={false}
              >
                {document.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-row items-center justify-between gap-6">
        <p>
          Feito por{" "}
          <a
            className="text-foreground decoration-border hover:decoration-foreground underline underline-offset-4 transition-colors"
            href="https://host-matheus-moraes.vercel.app"
            target="_blank"
            rel="noreferrer"
          >
            Matheus Moraes
          </a>
        </p>
        <div className="flex items-center gap-3">
          <Button asChild size="icon-sm" variant="link">
            <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" aria-label="Falar pelo WhatsApp">
              <SimpleIcon icon={siWhatsapp} aria-hidden className="size-4 fill-current" />
            </a>
          </Button>
        </div>
      </div>
    </footer>
  );
}
