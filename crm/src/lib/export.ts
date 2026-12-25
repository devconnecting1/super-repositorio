// A lista de pessoas numa planilha que o Excel daqui abre certo e que a importação do SIGRA lê de volta.
import type { Client } from "@/app/(main)/dashboard/clientes/_components/data";
import { brazilDay, formatDay } from "@/lib/brazil-date";
import { template } from "@/lib/import";
import { responsibleName, type TeamMember } from "@/lib/team";
import { brazilWhatsApp } from "@/lib/whatsapp";

/**
 * O Excel trata como fórmula o que começa com = + - ou @, e um nome pode vir do link de captação, escrito por
 * qualquer pessoa. O apóstrofo na frente deixa como texto.
 */
function cell(text: string) {
  const line = text.replace(/[\t\r\n]+/g, " ").trim();
  return /^[=+\-@]/.test(line) ? `'${line}` : line;
}

/** "(21) 99999-0000": só com números, o Excel troca o telefone por 5,52E+12 e perde o final. */
function phone(value: string) {
  const full = brazilWhatsApp(value);
  return full ? `(${full.slice(2, 4)}) ${full.slice(4, -4)}-${full.slice(-4)}` : value;
}

const day = (value: string | undefined) => (value ? formatDay(value) : "");

export function peopleSheet(people: Client[], { detailLabel, team }: { detailLabel: string; team: TeamMember[] }) {
  // Sozinho na conta, a coluna do responsável seria sempre igual.
  const shared = team.length > 1;
  const header = [
    "Nome",
    "WhatsApp",
    detailLabel,
    "Etapa",
    "Origem",
    ...(shared ? ["Responsável"] : []),
    "Último contato",
    "Próximo passo",
    "Prazo",
    "Não fechou em",
    "Motivo",
    "Cadastrado em",
  ];
  const rows = people.map((person) =>
    [
      person.name,
      phone(person.phone),
      person.detail,
      person.stage,
      person.origin,
      ...(shared ? [person.responsibleId ? responsibleName(team, person.responsibleId) : ""] : []),
      day(person.lastContactDay),
      person.next?.title ?? "",
      day(person.next?.due),
      day(person.lostOn),
      person.lostReason ?? "",
      day(person.createdAt && brazilDay(person.createdAt)),
    ].map(cell),
  );
  return template([header, ...rows]);
}
