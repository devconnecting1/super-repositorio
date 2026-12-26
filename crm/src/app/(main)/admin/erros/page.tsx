import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import type { ErrorRow } from "@/lib/supabase/database.types";
import { issuesStatus } from "@/server/errors/issues";
import { listErrors } from "@/server/errors/list";
import { getPresentation } from "@/server/session";

import { ResolveButton, TestButton } from "./_components/error-buttons";

export const metadata: Metadata = {
  title: "Erros do sistema",
  robots: { index: false, follow: false },
};

const at = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const times = new Intl.NumberFormat("pt-BR");

const ISSUES = {
  ligado: "Issues do projeto: ligado. Cada problema novo vira um item lá.",
  desligado: "Issues do projeto: desligado. Falta criar a variável SIGRA_ERROS_TOKEN na Vercel.",
  recusado: "Issues do projeto: o token não foi aceito. Confira a permissão dele ou crie outro.",
};

function Fact({ label, children }: { readonly label: string; readonly children: string }) {
  if (!children) return null;
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="bg-muted rounded-md px-2 py-1 font-mono text-xs break-all whitespace-pre-wrap">{children}</dd>
    </div>
  );
}

function Item({ item }: { readonly item: ErrorRow }) {
  const resolved = item.resolved_at !== null;
  return (
    <li className="flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={item.level === "erro" ? "destructive" : "secondary"}>
          {item.level === "erro" ? "Erro" : "Aviso"}
        </Badge>
        <p className="text-sm font-medium break-all">{item.name}</p>
        <p className="text-muted-foreground text-xs">
          {[
            item.source === "navegador" ? "No navegador" : "No servidor",
            `${times.format(item.occurrences)} ${Number(item.occurrences) === 1 ? "vez" : "vezes"}`,
            `última em ${at.format(new Date(item.last_seen))}`,
          ].join(" · ")}
        </p>
      </div>
      <p className="text-sm break-words">{item.message || "Sem mensagem."}</p>
      {item.route ? <p className="text-muted-foreground text-xs break-all">{item.route}</p> : null}
      <details>
        <summary className="text-muted-foreground cursor-pointer text-xs">Detalhes</summary>
        <dl className="flex flex-col gap-2 pt-2">
          <Fact label="Arquivo, linha e coluna">{item.frames}</Fact>
          <Fact label="Telas antes do erro">{item.trail.join(" → ")}</Fact>
          <Fact label="Aparelho">{item.device}</Fact>
          <Fact label="Commit">{item.release}</Fact>
          <Fact label="Primeira vez">{at.format(new Date(item.first_seen))}</Fact>
        </dl>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <ResolveButton id={item.id} resolved={resolved} />
        {item.issue_number ? <p className="text-muted-foreground text-xs">Issue nº {item.issue_number}</p> : null}
      </div>
    </li>
  );
}

function Items({ items }: { readonly items: ErrorRow[] }) {
  return (
    <ul className="bg-card divide-y rounded-lg border">
      {items.map((item) => (
        <Item key={item.id} item={item} />
      ))}
    </ul>
  );
}

function Errors({ items }: { readonly items: Awaited<ReturnType<typeof listErrors>> }) {
  if (items === "sem-chave") return <p className="text-sm">Falta a chave secreta do Supabase neste site.</p>;
  if (items === "sem-tabela") return <p className="text-sm">A tabela de erros ainda não existe no banco.</p>;
  if (items.length === 0) return <p className="text-sm">Nenhum erro registrado até agora.</p>;

  const open = items.filter((item) => item.resolved_at === null);
  const done = items.filter((item) => item.resolved_at !== null);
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
  // Coisa de quem cuida do sistema: fica fechada durante uma apresentação.
  if (await getPresentation()) redirect("/admin");

  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) redirect("/admin");

  const [items, issues] = await Promise.all([listErrors(), issuesStatus()]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight">Erros do sistema</h1>
        <p className="text-muted-foreground text-sm">
          O que quebrou no SIGRA, um item por problema. Nomes, telefones, e-mails e documentos são tirados antes de
          guardar.
        </p>
      </div>
      <section aria-label="Envio para os Issues" className="flex flex-col items-start gap-3 rounded-lg border p-3">
        <p className="text-sm">{ISSUES[issues]}</p>
        <TestButton />
      </section>
      <Errors items={items} />
      <Link href="/admin" prefetch={false} className="text-sm underline underline-offset-4">
        Voltar ao administrador
      </Link>
    </main>
  );
}
