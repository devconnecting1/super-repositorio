import Link from "next/link";

import { APP_CONFIG } from "@/config/app-config";

// Só telas que todo ramo tem: as outras dependem do ramo escolhido no cadastro.
const includedScreens = [
  { name: "Início", href: "/dashboard/default" },
  { name: "CRM", href: "/dashboard/crm" },
  { name: "Finanças", href: "/dashboard/finance" },
  { name: "Calendário", href: "/dashboard/calendar" },
  { name: "Tarefas", href: "/dashboard/tasks" },
  { name: "Chat", href: "/dashboard/chat" },
  { name: "Perfil", href: "/dashboard/profile" },
];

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
              O SIGRA reúne mais de 25 telas para cuidar de clientes, vendas e operação.
            </h2>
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
                <li key={screen.name}>
                  <Link
                    className="decoration-border hover:decoration-foreground underline underline-offset-4 transition-colors"
                    href={screen.href}
                    prefetch={false}
                  >
                    {screen.name}
                  </Link>
                </li>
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
