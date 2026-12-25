import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { feedbackTopicLabel } from "@/lib/feedback";
import { firstName, whatsappLink } from "@/lib/whatsapp";
import { type FeedbackItem, listFeedback } from "@/server/feedback-list";
import { getPresentation } from "@/server/session";

import { DoneButton } from "./_components/done-button";

export const metadata: Metadata = {
  title: "Feedback dos clientes",
  robots: { index: false, follow: false },
};

const sentAt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function Items({ items }: { readonly items: FeedbackItem[] }) {
  return (
    <ul className="bg-card divide-y rounded-lg border">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-2 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{item.company}</p>
            <p className="text-muted-foreground text-xs">
              {[item.person, item.email, sentAt.format(new Date(item.sentAt))].filter(Boolean).join(" · ")}
            </p>
          </div>
          {item.topics.length > 0 && (
            <ul aria-label="Opções marcadas" className="flex flex-wrap gap-1">
              {item.topics.map((topic) => (
                <li key={topic}>
                  <Badge variant={topic === "problema" ? "destructive" : "secondary"}>
                    {feedbackTopicLabel(topic)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          {item.message && <p className="text-sm break-words whitespace-pre-wrap">{item.message}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {item.whatsapp && (
              <Button asChild size="sm" variant="outline">
                <a
                  href={whatsappLink(
                    `Olá${item.person ? `, ${firstName(item.person)}` : ""}! Recebi o seu feedback no SIGRA.`,
                    item.whatsapp,
                  )}
                  target="_blank"
                  rel="noreferrer"
                >
                  Chamar no WhatsApp
                </a>
              </Button>
            )}
            <DoneButton id={item.id} done={item.done} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Feedback({ items }: { readonly items: FeedbackItem[] | null }) {
  if (!items) return <p className="text-sm">Falta a chave secreta do Supabase neste site.</p>;
  if (items.length === 0) return <p className="text-sm">Nenhum cliente mandou feedback ainda.</p>;

  const open = items.filter((item) => !item.done);
  const done = items.filter((item) => item.done);
  return (
    <>
      {open.length > 0 ? <Items items={open} /> : <p className="text-sm">Nada em aberto.</p>}
      {done.length > 0 && (
        <section aria-labelledby="resolvidos" className="flex flex-col gap-2">
          <h2 id="resolvidos" className="text-muted-foreground text-sm font-medium">
            Resolvidos
          </h2>
          <Items items={done} />
        </section>
      )}
    </>
  );
}

export default async function Page() {
  // Mensagens de clientes de verdade: ficam fechadas durante uma apresentação.
  if (await getPresentation()) redirect("/admin");

  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect("/admin");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight">Feedback dos clientes</h1>
        <p className="text-muted-foreground text-sm">
          O que mandaram pelo botão Feedback do painel, do mais novo para o mais antigo.
        </p>
      </div>
      <Feedback items={await listFeedback()} />
      <Link href="/admin" prefetch={false} className="text-sm underline underline-offset-4">
        Voltar ao administrador
      </Link>
    </main>
  );
}
