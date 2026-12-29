import Link from "next/link";

const STEPS = [
  { title: "Ligue os canais", text: "Cada canal é conectado uma vez, com a conta da própria empresa." },
  { title: "Receba tudo na mesma fila", text: "A mensagem chega com o canal, o nome e o que já foi conversado." },
  { title: "Responda e registre", text: "A conversa fica na ficha do cliente, com o próximo passo combinado." },
];

export function Steps() {
  return (
    <section aria-labelledby="passos-titulo" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs font-medium">Como vai funcionar</p>
        <h2 className="text-xl leading-7 tracking-tight text-pretty" id="passos-titulo">
          Três passos, do primeiro “oi” ao próximo combinado.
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
      <p className="bg-muted/40 rounded-xl border p-4 text-sm leading-6">
        <span className="font-medium">Enquanto o Balcão não abre,</span> o SIGRA já cadastra clientes, organiza a agenda
        e deixa a mensagem pronta para você enviar pelo WhatsApp.{" "}
        <Link href="/" prefetch={false} className="underline underline-offset-4">
          Conhecer o SIGRA
        </Link>
        .
      </p>
    </section>
  );
}
