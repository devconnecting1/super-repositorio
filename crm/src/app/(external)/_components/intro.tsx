import { CallToAction } from "./call-to-action";

export function Intro() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground text-xs font-medium">
          Sinergia entre Inteligência e Gente, com Resultados e Automação
        </p>
        <h1 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl" id="hero-title">
          Saiba todo dia quem precisa do seu retorno.
        </h1>
        <p className="text-muted-foreground text-sm leading-6 sm:text-base">
          Um CRM em português com clientes, agenda e mensagens prontas de WhatsApp, e as telas do seu ramo: imobiliária,
          clínica, escola, salão, loja e outros.
        </p>
      </div>

      <CallToAction />
    </div>
  );
}
