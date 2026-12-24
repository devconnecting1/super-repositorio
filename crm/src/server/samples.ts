// Os cadastros de exemplo do teste grátis, tirados dos mesmos exemplos do modo apresentação. Vão com a marca
// `sample`, para a pessoa apagar todos de uma vez; o que ela mudar perde a marca no banco e fica.
import { sampleItems } from "@/app/(main)/dashboard/_components/catalog/data";
import type { SegmentId } from "@/data/segments";
import { todayInBrazil } from "@/lib/brazil-date";
import { demoData } from "@/lib/demo-data";
import { modulesOf } from "@/lib/modules-of";
import { createAdminClient } from "@/lib/supabase/admin";

import type { Session } from "./session";

/** A ordem importa: as tarefas vêm antes das pessoas a quem estão ligadas. */
const TABLES = ["tasks", "events", "tickets", "charges", "catalog_items", "records", "clients"] as const;

const CATALOG_KINDS = ["cardapio", "servicos", "planos"] as const;
const BOARD_KINDS = ["pedidos", "orcamentos", "ordens", "chamados"] as const;
const AGENDA_KINDS = ["atendimentos", "visitas"] as const;
const RECORD_KINDS = ["matriculas", "turmas", "processos", "prazos", "imoveis", "contratos"] as const;

/** Apaga os exemplos que ninguém mudou. Com o login da pessoa: o banco só alcança a própria empresa. */
export async function deleteSamples({ supabase }: Session) {
  for (const table of TABLES) {
    const { error } = await supabase.from(table).delete().eq("sample", true);
    if (error) return error;
  }
  return null;
}

/** Grava os exemplos das telas que o segmento tem. */
async function insertSamples({ supabase, account }: Session, segment: SegmentId, teamSize: string | null) {
  const demo = demoData(segment);
  const has = modulesOf(segment, teamSize);
  const company = { company_id: account.companyId, sample: true };

  const writes: PromiseLike<{ error: { message: string } | null }>[] = [];

  const people = has("/dashboard/clientes")
    ? (await demo.listClients()).map((person) => ({ ...person, id: crypto.randomUUID() }))
    : [];
  if (people.length > 0) {
    const added = await supabase.from("clients").insert(
      people.map(({ id, name, phone, stage, origin, detail, lastContactDay, createdAt }) => ({
        ...company,
        id,
        name,
        phone,
        stage,
        origin,
        detail,
        last_contact: lastContactDay,
        created_at: createdAt,
        responsible_id: account.userId,
      })),
    );
    if (added.error) return added.error;
  }

  const tasks = await demo.listTasks();
  const steps = people.flatMap(({ id, next }) =>
    next ? [{ ...company, title: next.title, due_date: next.due, client_id: id }] : [],
  );
  writes.push(
    supabase
      .from("tasks")
      .insert(
        tasks.map((task) => ({ ...company, title: task.title, due_date: task.due, done_at: task.doneAt ?? null })),
      ),
  );
  if (steps.length > 0) writes.push(supabase.from("tasks").insert(steps));

  if (has("/dashboard/cobrancas")) {
    const charges = await demo.listCharges();
    writes.push(
      supabase.from("charges").insert(
        charges.map(({ person, description, value, due, paidAt }) => ({
          ...company,
          person,
          description,
          value,
          due_date: due ?? todayInBrazil(),
          paid_at: paidAt ?? null,
        })),
      ),
    );
  }

  for (const kind of CATALOG_KINDS) {
    if (!has(`/dashboard/${kind}`)) continue;
    const items = sampleItems(kind).map(({ name, category, detail, price }) => ({
      ...company,
      kind,
      name,
      category,
      detail,
      price,
    }));
    writes.push(supabase.from("catalog_items").insert(items));
  }

  for (const kind of BOARD_KINDS) {
    if (!has(`/dashboard/${kind}`)) continue;
    // A lista vem do mais novo para o mais antigo; o número é dado na ordem de entrada.
    const tickets = (await demo.listTickets(kind)).reverse().map(({ person, description, value, stage }) => ({
      ...company,
      kind,
      person,
      description,
      value,
      stage,
    }));
    writes.push(supabase.from("tickets").insert(tickets));
  }

  for (const kind of AGENDA_KINDS) {
    if (!has(`/dashboard/${kind}`)) continue;
    const events = (await demo.listEvents(kind)).map(({ subject, person, start }) => ({
      ...company,
      kind,
      subject,
      person,
      starts_at: start,
    }));
    writes.push(supabase.from("events").insert(events));
  }

  for (const kind of RECORD_KINDS) {
    if (!has(`/dashboard/${kind}`)) continue;
    const records = (await demo.listRecords(kind)).map(({ name, detail, status, value, deal, due, createdAt }) => ({
      ...company,
      kind,
      name,
      detail,
      status,
      value: value ?? null,
      deal: deal ?? null,
      due_date: due ?? null,
      created_at: createdAt,
    }));
    writes.push(supabase.from("records").insert(records));
  }

  const results = await Promise.all(writes);
  return results.find((result) => result.error)?.error ?? null;
}

/**
 * Na conta em teste, coloca os exemplos do segmento escolhido. Uma vez só; se o segmento mudar antes de a pessoa
 * apagar os exemplos, eles são trocados pelos do novo segmento. O que ela criou ou mudou fica.
 */
export async function prepareSamples(session: Session, segment: SegmentId, teamSize: string | null) {
  const admin = createAdminClient();
  if (!admin) return;
  const companies = () => admin.from("companies");
  const { companyId, segment: previous } = session.account;

  const { data } = await companies()
    .select("trial_ends_at, samples_seeded_at, samples_removed_at")
    .eq("id", companyId)
    .maybeSingle();
  // Só durante o teste: fora dele o banco não deixaria gravar, ou a empresa nunca teve exemplos.
  if (!data?.trial_ends_at || data.trial_ends_at < todayInBrazil() || data.samples_removed_at) return;

  if (data.samples_seeded_at) {
    if (previous === segment) return;
    if (await deleteSamples(session)) return;
    const released = await companies().update({ samples_seeded_at: null }).eq("id", companyId);
    if (released.error) return;
  }

  // Marca antes de gravar: dois cliques não podem colocar os exemplos duas vezes.
  const claim = await companies()
    .update({ samples_seeded_at: new Date().toISOString() })
    .eq("id", companyId)
    .is("samples_seeded_at", null)
    .select("id");
  if (!claim.data?.length) return;

  const error = await insertSamples(session, segment, teamSize);
  if (error) {
    console.error("teste grátis: não consegui gravar os exemplos", error.message);
    // Sem exemplos pela metade: a próxima escolha de segmento tenta de novo.
    await deleteSamples(session);
    await companies().update({ samples_seeded_at: null }).eq("id", companyId);
  }
}
