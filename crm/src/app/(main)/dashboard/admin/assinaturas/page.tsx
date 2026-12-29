import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { format, parseISO } from "date-fns";
import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app-config";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { BILLING_PATH } from "@/lib/billing";
import { daysBetween, todayInBrazil } from "@/lib/brazil-date";
import { CUSTOM_PLAN, findPlan, planName } from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";
import { type CompanyBilling, listCompanyBilling } from "@/server/billing/admin-list";
import { getPresentation, getSession } from "@/server/session";

import { PageTitle } from "../../_components/stats";
import { AgreedPriceForm } from "./_components/agreed-price-form";
import { ContinueProjects } from "./_components/continue-projects";
import { PaymentActions } from "./_components/payment-actions";
import { PlanSelect } from "./_components/plan-select";
import { SegmentSelect } from "./_components/segment-select";

export const metadata: Metadata = {
  title: "Quem pagou",
  robots: { index: false, follow: false },
};

// A criação de um projeto novo leva alguns minutos depois do botão.
export const maxDuration = 300;

const PROJECT_LABEL: Record<string, string> = {
  fila: "Projeto na fila",
  aguardando_org: "Projeto esperando o Pro",
  criando: "Criando o projeto",
  configurando: "Preparando o banco",
  pronto: "Projeto pronto",
  erro: "Erro no projeto",
};

function storageLabel({ storage }: CompanyBilling) {
  if (!storage) return "";
  const limit = storage.total === null ? "" : ` de ${sizeText(storage.total)}`;
  const nearlyFull = storage.total !== null && storage.used >= storage.total * 0.8;
  return `Fotos e arquivos: ${sizeText(storage.used)}${limit}${nearlyFull ? " (quase cheio)" : ""}`;
}

/** Os avisos do topo: o que espera o dono no painel do Supabase e o que deu errado. */
function Projects({ companies }: { companies: CompanyBilling[] | null }) {
  const stuck = (companies ?? []).filter(({ project }) => ["aguardando_org", "erro"].includes(project?.status ?? ""));
  if (stuck.length === 0) return null;
  const details = [...new Set(stuck.map(({ project }) => project?.detail).filter(Boolean))];

  return (
    <div className="bg-muted/50 flex flex-col gap-2 rounded-lg border p-3 text-sm">
      <p className="font-medium">Projetos de clientes parados: {stuck.length}</p>
      {details.map((detail) => (
        <p key={detail} className="text-muted-foreground">
          {detail}
        </p>
      ))}
      <ContinueProjects />
    </div>
  );
}

const day = (date: string) => format(parseISO(date), "dd/MM");

function situation(company: CompanyBilling) {
  if (company.requested) return { label: "Esperando o PIX", late: false };
  if (company.value === null && !company.open) return { label: "Sem assinatura", late: false };
  if (!company.open) return { label: "Em dia", late: false };
  const late = daysBetween(company.open.due, todayInBrazil());
  if (late > 0) return { label: late === 1 ? "Atrasada há 1 dia" : `Atrasada há ${late} dias`, late: true };
  return { label: `Vence em ${day(company.open.due)}`, late: false };
}

/** O próximo PIX que se espera desta empresa. */
function expected({ requested, open }: CompanyBilling) {
  if (requested) return { invoice: null, value: requested.value, label: "primeiro pagamento" };
  return open && { invoice: open.id, value: open.value, label: `vencimento ${day(open.due)}` };
}

/** Abre o WhatsApp com o texto pronto. Nada é enviado sem o administrador tocar em enviar. */
function reminderLink({ name, phone, open }: CompanyBilling) {
  if (!phone || !open) return null;
  const verb = daysBetween(todayInBrazil(), open.due) < 0 ? "venceu" : "vence";
  const text =
    `Olá! A mensalidade do SIGRA de ${name}, de ${formatCurrency(open.value)}, ${verb} em ${day(open.due)}. ` +
    `Dá para pagar por PIX em ${APP_CONFIG.url}${BILLING_PATH}`;
  return `https://wa.me/55${phone}?text=${encodeURIComponent(text)}`;
}

function payingLabel({ value, agreed, plan: contracted, requested }: CompanyBilling) {
  if (requested) {
    const plan = findPlan(requested.plan)?.name ?? planName(requested.value, agreed);
    return `Pediu ${plan ? `o plano ${plan}` : "a assinatura"}: ${formatCurrency(requested.value)} por mês`;
  }
  if (value === null) {
    return agreed === null ? "Ainda não paga nada" : `Combinado: ${formatCurrency(agreed)}, falta assinar`;
  }
  const plan = findPlan(contracted)?.name ?? planName(value, agreed);
  return `${plan ? `${plan} · ` : ""}${formatCurrency(value)} por mês`;
}

function Companies({ companies, ownId }: { companies: CompanyBilling[] | null; ownId: string | null }) {
  if (!companies) return <p className="text-sm">Falta a chave secreta do Supabase neste site.</p>;
  if (companies.length === 0) return <p className="text-sm">Nenhuma empresa criou conta ainda.</p>;

  return (
    <ul className="bg-card divide-y rounded-lg border">
      {companies.map((company) => {
        const { label, late } = situation(company);
        const link = reminderLink(company);
        return (
          <li key={company.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{company.name}</p>
              <p className="text-muted-foreground text-xs">
                {payingLabel(company)}
                {company.lastPaid ? ` · último pagamento em ${day(company.lastPaid)}` : ""}
              </p>
              <p className="text-muted-foreground text-xs">
                {[storageLabel(company), company.project && PROJECT_LABEL[company.project.status]]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={late ? "destructive" : "secondary"}>{label}</Badge>
              <PaymentActions
                companyId={company.id}
                name={company.name}
                due={expected(company)}
                contracted={company.value !== null || company.requested !== null}
              />
              {link && (
                <Button asChild size="sm" variant="outline">
                  <a href={link} target="_blank" rel="noreferrer">
                    Lembrar no WhatsApp
                  </a>
                </Button>
              )}
            </div>
            <SegmentSelect
              companyId={company.id}
              name={company.name}
              segment={company.segment}
              own={company.id === ownId}
            />
            {company.value !== null && <PlanSelect companyId={company.id} name={company.name} plan={company.plan} />}
            <AgreedPriceForm companyId={company.id} name={company.name} agreed={company.agreed} />
          </li>
        );
      })}
    </ul>
  );
}

export default async function Page() {
  // Lista de clientes de verdade: fica fechada durante uma apresentação.
  if (await getPresentation()) redirect(ADMIN_PATH);

  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect(ADMIN_PATH);
  const [companies, session] = await Promise.all([listCompanyBilling(), getSession()]);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Quem pagou e quem deve" description="As mensalidades das empresas que usam o SIGRA." />
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          O valor combinado é o plano {CUSTOM_PLAN.name}. Em quem já assinou, vale para a fatura em aberto e as
          próximas. Salvar o campo vazio só apaga o registro: o que a empresa já paga não muda.
        </p>
        <p className="text-muted-foreground text-sm">Cada conta usa um segmento; a troca, a pedido dela, é aqui.</p>
        <p className="text-muted-foreground text-sm">
          O PIX cai na sua conta. Toque em "Recebi o PIX" só depois de conferir no banco: é isso que libera a conta.
        </p>
      </div>
      <Projects companies={companies} />
      <Companies companies={companies} ownId={session?.account.companyId ?? null} />
    </div>
  );
}
