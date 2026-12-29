import Link from "next/link";

import { MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { NOTIFY_LINK } from "../contact";

const LINKS = [
  { href: "/", label: "SIGRA" },
  { href: "/privacidade", label: "Política de Privacidade" },
  { href: "/termos", label: "Termos de Uso" },
];

export function BalcaoClosing() {
  return (
    <>
      <section aria-labelledby="avisar-titulo" className="bg-muted/40 flex flex-col gap-4 rounded-xl border p-5 sm:p-8">
        <h2 className="text-xl leading-7 tracking-tight text-pretty sm:text-2xl" id="avisar-titulo">
          Quer saber quando o Balcão abrir?
        </h2>
        <p className="text-muted-foreground text-sm leading-6">
          Chame no WhatsApp e conte por onde os seus clientes mais falam com você.
        </p>
        <div>
          <Button asChild>
            <a href={NOTIFY_LINK} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden data-icon="inline-start" />
              Quero ser avisado
            </a>
          </Button>
        </div>
      </section>
      <Separator />
      <footer className="text-muted-foreground flex flex-col gap-3 text-sm sm:flex-row sm:justify-between">
        <nav aria-label="SIGRA e documentos">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  className="decoration-border hover:decoration-foreground inline-block py-1 underline underline-offset-4 transition-colors"
                  href={link.href}
                  prefetch={false}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="py-1">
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
      </footer>
    </>
  );
}
