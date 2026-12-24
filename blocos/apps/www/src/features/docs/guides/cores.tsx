import { Lista, Texto, Titulo } from "../prose";

const cores = [
  { nome: "background", amostra: "bg-background", uso: "Fundo da página." },
  { nome: "card", amostra: "bg-card", uso: "Cartões, janelas e campos sobre o fundo." },
  { nome: "foreground", amostra: "bg-foreground", uso: "Texto principal." },
  { nome: "muted", amostra: "bg-muted", uso: "Áreas apagadas, como linhas selecionadas." },
  { nome: "muted-foreground", amostra: "bg-muted-foreground", uso: "Texto de apoio e legendas." },
  { nome: "primary", amostra: "bg-primary", uso: "A ação principal da tela. Uma só." },
  { nome: "secondary", amostra: "bg-secondary", uso: "Ações e selos neutros." },
  { nome: "destructive", amostra: "bg-destructive", uso: "Apagar, falhas e valores vencidos." },
  { nome: "border", amostra: "bg-border", uso: "Linhas e contornos." },
  { nome: "ring", amostra: "bg-ring", uso: "Contorno de quem navega pelo teclado." },
];

export default function Guia() {
  return (
    <>
      <Texto>
        As peças usam nomes de função em vez de cores fixas. Trocar o valor de um nome muda o sistema inteiro, no claro
        e no escuro.
      </Texto>
      <ul className="grid gap-2 sm:grid-cols-2">
        {cores.map((cor) => (
          <li key={cor.nome} className="flex items-center gap-3 rounded-xl border bg-card p-3">
            <span aria-hidden="true" className={`size-10 shrink-0 rounded-lg border ${cor.amostra}`} />
            <span className="min-w-0 text-sm">
              <span className="block font-mono">{cor.nome}</span>
              <span className="text-muted-foreground">{cor.uso}</span>
            </span>
          </li>
        ))}
      </ul>
      <Titulo>Recomendações</Titulo>
      <Lista
        itens={[
          "Cor sozinha não informa: junte um texto ou um ícone, como em “Vencida”.",
          "Verde e âmbar ficam para situações (pago, atenção), não para decorar.",
          "Gráficos usam chart-1 a chart-5 ou a cor principal; poucas séries por vez.",
        ]}
      />
    </>
  );
}
