import { APP_CONFIG } from "@/config/app-config";

// Só telas que todo segmento tem: as outras dependem do segmento escolhido no cadastro.
const includedScreens = ["Início", "CRM", "Calendário", "Tarefas", "Perfil"];

const technologies = [
  { name: "Next.js", href: "https://nextjs.org" },
  { name: "React", href: "https://react.dev" },
  { name: "TypeScript", href: "https://www.typescriptlang.org" },
  { name: "Tailwind CSS", href: "https://tailwindcss.com" },
  { name: "shadcn/ui", href: "https://ui.shadcn.com" },
];

export function Overview() {
  return (
    <section aria-labelledby="overview-title">
      <div className="grid grid-cols-1 gap-12 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:gap-16">
        <div className="flex flex-col gap-10 md:gap-12">
          <div className="flex flex-col gap-4">
            <p className="text-muted-foreground text-xs font-medium">Sobre</p>
            <h2 className="text-xl leading-7 tracking-tight text-pretty" id="overview-title">
              O SIGRA reúne clientes, agenda, tarefas e os módulos do seu segmento num só lugar.
            </h2>
            {process.env.SIGRA_GOOGLE && (
              <p className="text-muted-foreground text-sm leading-6">
                Quem quiser liga a própria conta Google: os compromissos vão para a Google Agenda e os e-mails escritos
                no SIGRA saem pelo Gmail.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <p className="text-muted-foreground text-xs font-medium">Deixe com a sua cara</p>
            <p className="text-muted-foreground text-sm leading-6">
              Ajuste fontes, temas, largura do conteúdo, barra superior e barra lateral. As preferências ficam salvas no
              seu navegador.
            </p>
            <p className="text-muted-foreground text-sm leading-6">
              Quer o SIGRA no seu negócio?{" "}
              <a
                href={APP_CONFIG.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                Fale pelo WhatsApp
              </a>
              .
            </p>
            <p className="text-muted-foreground text-sm leading-6">
              Procurando blocos avulsos? Conheça o{" "}
              <a href="https://host-blocos.vercel.app" className="text-foreground underline underline-offset-4">
                Blocos
              </a>
              .
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 grid-rows-[auto_1fr] gap-6 sm:gap-10">
          <div className="flex flex-col gap-4">
            <h3 className="text-muted-foreground text-xs font-medium">Telas em destaque</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {includedScreens.map((screen) => (
                <li key={screen}>{screen}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-muted-foreground text-xs font-medium">Tecnologias</h3>
            <ul className="flex flex-col gap-1 text-sm">
              {technologies.map((technology) => (
                <li key={technology.name}>
                  <a
                    className="decoration-border hover:decoration-foreground underline underline-offset-4 transition-colors"
                    href={technology.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {technology.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
