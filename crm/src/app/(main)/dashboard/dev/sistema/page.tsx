import Link from "next/link";

import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import type { DevSecurity } from "@/lib/developer";
import { readPanel, serverSettings } from "@/server/developer";

import { StatCard } from "../../_components/stats";
import { counted, DevPage, momentText, numberText, Row, Rows, Section, Stats } from "../_components/panel";

export const metadata: Metadata = {
  title: "Sistema",
  robots: { index: false, follow: false },
};

const SHORTCUTS = [
  { href: "/dashboard/admin/erros", label: "Erros do sistema" },
  { href: "/dashboard/admin/feedback", label: "Feedback dos clientes" },
  { href: "/dashboard/admin/assinaturas", label: "Quem pagou" },
  { href: "/dashboard/admin/lucro", label: "Lucro" },
];

async function System({ data }: { data: DevSecurity }) {
  const release = process.env.SIGRA_RELEASE;
  const settings = await serverSettings();
  return (
    <>
      <Stats>
        <StatCard
          label="Códigos errados em 24 horas"
          value={numberText(data.wrong_codes_24h)}
          hint={data.last_wrong_code ? `Último em ${momentText(data.last_wrong_code)}` : "Nenhum até agora"}
        />
        <StatCard label="Contas que entraram em 24 horas" value={numberText(data.sessions_24h)} />
        <StatCard
          label="Contas apagadas em 30 dias"
          value={numberText(data.deleted_30d)}
          hint={`${numberText(data.deleted_total)} desde o começo`}
        />
        <StatCard label="E-mails sem confirmar" value={numberText(data.unconfirmed)} />
      </Stats>
      <p className="text-muted-foreground text-sm">
        {counted(data.wrong_codes_7d, "código errado", "códigos errados")} em 7 dias,{" "}
        {counted(data.two_steps, "conta com duas etapas", "contas com duas etapas")} e{" "}
        {counted(data.open_invites, "convite aberto", "convites abertos")}.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Chaves" description="Só se cada uma existe. O valor nunca aparece.">
          <Rows>
            {settings.map((setting) => (
              <Row key={setting.name} title={setting.use} detail={setting.name}>
                <Badge variant={setting.ready ? "secondary" : "destructive"}>
                  {setting.ready ? "Configurada" : "Falta"}
                </Badge>
              </Row>
            ))}
          </Rows>
        </Section>
        <div className="flex flex-col gap-6">
          <Section title="Atalhos">
            <Rows>
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.href}>
                  <Link
                    href={shortcut.href}
                    prefetch={false}
                    className="hover:bg-muted/50 block p-3 text-sm underline-offset-4 hover:underline"
                  >
                    {shortcut.label}
                  </Link>
                </li>
              ))}
            </Rows>
          </Section>
          <Section title="O que este painel não mostra">
            <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-5 text-sm">
              <li>O que cada empresa cadastra: são dados dos clientes dela.</li>
              <li>Senhas, chaves, tokens e códigos de convite.</li>
              <li>Tráfego, registros e cópias de segurança do Supabase: ficam no painel do Supabase.</li>
            </ul>
          </Section>
          {release && <p className="text-muted-foreground text-xs">Versão publicada: {release}</p>}
        </div>
      </div>
    </>
  );
}

export default async function Page() {
  return (
    <DevPage title="Sistema" description="Segurança e configuração do SIGRA." panel={await readPanel("dev_security")}>
      {(data) => <System data={data} />}
    </DevPage>
  );
}
