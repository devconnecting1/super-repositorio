import Link from "next/link";

import { APP_CONFIG } from "@/config/app-config";
import { PUBLIC_SEGMENTS, type Segment } from "@/data/segments";
import { clientMenu } from "@/lib/access";

const STEPS = [
  { title: "Escolha o seu ramo", text: "Depois de criar a conta, o menu já vem com as telas do seu negócio." },
  {
    title: "Traga os clientes",
    text: "Importe uma planilha, cadastre na hora ou mande o link para a pessoa se cadastrar sozinha.",
  },
  { title: "Siga a lista de hoje", text: "O Início mostra o que atrasou, o que é para hoje e quem ficou sem retorno." },
];

const list = new Intl.ListFormat("pt-BR");

/** As telas do ramo, tiradas do mesmo menu que o cliente vê: a página não promete o que não existe. */
function screens(segment: Segment) {
  const names = clientMenu(segment, null)
    .core.filter((name) => name !== "Início")
    // "Planos" é o que a academia vende: aqui o nome sozinho confunde.
    .map((name) => (name === "Planos" ? "planos que você vende" : name.toLowerCase()));
  const text = list.format(names);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function HowItWorks() {
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="passos-titulo" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-medium">Como funciona</p>
          <h2 className="text-xl leading-7 tracking-tight text-pretty" id="passos-titulo">
            Três passos para não deixar ninguém sem resposta.
          </h2>
        </div>
        <ol className="grid gap-5 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-1.5 border-t pt-4">
              <span aria-hidden className="text-muted-foreground text-xs tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="text-sm font-medium">{step.title}</h3>
              <p className="text-muted-foreground text-sm leading-6">{step.text}</p>
            </li>
          ))}
        </ol>
        {process.env.SIGRA_GOOGLE && (
          <p className="text-muted-foreground text-sm leading-6">
            Quem quiser liga a própria conta Google. Com a Google Agenda, os compromissos do SIGRA vão para a sua agenda
            e os eventos dela aparecem no SIGRA. Com o Gmail, os e-mails que você escreve no SIGRA saem pelo seu
            endereço, e o SIGRA não lê a sua caixa de entrada.{" "}
            <Link href="/privacidade" className="underline underline-offset-4">
              Veja como o SIGRA usa esses dados
            </Link>
            .
          </p>
        )}
      </section>

      <section aria-labelledby="ramos-titulo" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs font-medium">Para o seu ramo</p>
          <h2 className="text-xl leading-7 tracking-tight text-pretty" id="ramos-titulo">
            Cada negócio entra com as próprias telas.
          </h2>
        </div>
        <ul className="grid grid-cols-2 gap-3">
          {PUBLIC_SEGMENTS.filter((segment) => segment.id !== "outro").map((segment) => (
            <li key={segment.id} className="bg-card flex flex-col gap-3 rounded-xl border p-4 sm:flex-row">
              <span className="bg-background flex size-9 shrink-0 items-center justify-center rounded-lg border">
                <segment.icon aria-hidden className="size-4" />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium">{segment.name}</h3>
                <p className="text-muted-foreground text-xs leading-5">{screens(segment)}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-muted-foreground text-sm leading-6">
          Seu ramo não está aqui?{" "}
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
      </section>
    </div>
  );
}
