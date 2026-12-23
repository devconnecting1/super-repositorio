import { siGithub, siWhatsapp } from "simple-icons";

import { SimpleIcon } from "@/components/simple-icon";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";

export function Footer() {
  return (
    <footer>
      <div className="text-muted-foreground flex flex-row items-center justify-between gap-6 text-sm">
        <p>
          Feito por{" "}
          <a
            className="text-foreground decoration-border hover:decoration-foreground underline underline-offset-4 transition-colors"
            href="https://matheus-moraes-chi.vercel.app"
            target="_blank"
            rel="noreferrer"
          >
            Matheus Moraes
          </a>
        </p>
        <div className="flex items-center gap-3">
          <Button asChild size="icon-sm" variant="link">
            <a href={APP_CONFIG.repository} target="_blank" rel="noreferrer" aria-label="Ver o código no GitHub">
              <SimpleIcon icon={siGithub} aria-hidden className="size-4.5 fill-current" />
            </a>
          </Button>
          <Button asChild size="icon-sm" variant="link">
            <a href="https://wa.me/5521974699723" target="_blank" rel="noreferrer" aria-label="Falar pelo WhatsApp">
              <SimpleIcon icon={siWhatsapp} aria-hidden className="size-4 fill-current" />
            </a>
          </Button>
        </div>
      </div>
    </footer>
  );
}
