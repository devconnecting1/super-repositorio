import { Lista, Titulo } from "../prose";

const escala = [
  { uso: "Título da página", classe: "text-3xl font-light tracking-tight", exemplo: "Clientes" },
  { uso: "Título de seção", classe: "text-lg font-light tracking-tight", exemplo: "Dados da empresa" },
  { uso: "Título de cartão", classe: "text-base font-medium", exemplo: "Cobranças de março" },
  { uso: "Texto", classe: "text-sm", exemplo: "A visita está confirmada para quinta." },
  { uso: "Texto de apoio", classe: "text-sm text-muted-foreground", exemplo: "Aparece nas cobranças." },
  { uso: "Número em destaque", classe: "text-2xl font-light tabular-nums", exemplo: "R$ 5.998,00" },
];

export default function Guia() {
  return (
    <>
      <ul className="flex flex-col divide-y rounded-xl border bg-card">
        {escala.map((linha) => (
          <li key={linha.uso} className="grid gap-1 p-4 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-baseline">
            <span className="text-xs text-muted-foreground">
              {linha.uso}
              <code className="mt-1 block font-mono">{linha.classe}</code>
            </span>
            <span className={linha.classe}>{linha.exemplo}</span>
          </li>
        ))}
      </ul>
      <Titulo>Recomendações</Titulo>
      <Lista
        itens={[
          "Uma fonte só (o Blocos usa a Geist) e poucos tamanhos por tela.",
          "Alinhe números à direita com tabular-nums, para comparar linha a linha.",
          "Texto corrido com até uns 70 caracteres por linha.",
          "Maiúscula só no começo da frase, também em botões e títulos.",
        ]}
      />
    </>
  );
}
