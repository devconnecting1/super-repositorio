"use client";

import { type FormEvent, useState } from "react";

import Link from "next/link";

import { CreditCard, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SEGMENTS, type SegmentId, TEAM_SIZES } from "@/data/segments";
import { type Account, useAccount } from "@/lib/account-context.client";
import { BILLING_PATH } from "@/lib/billing";
import { useMe } from "@/lib/profile-choice.client";
import type { Invite, TeamMember } from "@/lib/team";
import { useSave } from "@/lib/use-save.client";
import { getInitials } from "@/lib/utils";
import { saveCompany } from "@/server/data-actions";

import { ProfileEditor } from "./profile-editor";
import { TeamCard } from "./team-card";

/** O que é da conta e da empresa, salvo de verdade: nome, foto, ramo e tamanho da equipe. */
export function AccountSettings({ team, invites }: { team: TeamMember[]; invites: Invite[] }) {
  const account = useAccount();
  const me = useMe();
  const [editing, setEditing] = useState(false);
  if (!account) return null;

  return (
    <div className="@container flex flex-col gap-4">
      <div className="space-y-2">
        <h1 className="text-3xl leading-none font-normal tracking-tight">Perfil e empresa</h1>
        <p className="text-muted-foreground text-sm">Seus dados e os da sua empresa no SIGRA.</p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar className="size-14">
            <AvatarImage src={me.avatar || undefined} alt="" />
            <AvatarFallback>{getInitials(me.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{me.name}</p>
            <p className="text-muted-foreground truncate text-sm">{me.email}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden data-icon="inline-start" />
            Nome e foto
          </Button>
        </CardContent>
      </Card>
      <ProfileEditor open={editing} onOpenChange={setEditing} />

      <Card>
        <CardHeader>
          <CardTitle>Empresa</CardTitle>
          <CardDescription>
            {account.role === "owner"
              ? "O ramo decide os módulos e os nomes que aparecem no menu."
              : "Nome, ramo e tamanho da equipe são mudados pelo dono da conta."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {account.role === "owner" ? (
            // A chave recomeça o formulário com o que ficou salvo.
            <CompanyForm key={`${account.company}:${account.segment}:${account.teamSize}`} account={account} />
          ) : (
            <p className="text-sm">
              {account.company} · {SEGMENTS.find((item) => item.id === account.segment)?.name}
            </p>
          )}
        </CardContent>
      </Card>

      {team.length > 0 && <TeamCard account={account} team={team} invites={invites} />}

      <Button asChild variant="outline" className="self-start">
        <Link href={BILLING_PATH} prefetch={false}>
          <CreditCard aria-hidden data-icon="inline-start" />
          Assinatura
        </Link>
      </Button>
    </div>
  );
}

function CompanyForm({ account }: { account: Account }) {
  const { saving, run } = useSave();
  const [nameError, setNameError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    if (!text("company")) {
      setNameError(true);
      return;
    }
    setNameError(false);
    if (account.presentation) return void toast.info("Na apresentação nada é salvo.");
    const values = {
      name: text("company"),
      segment: text("segment") as SegmentId,
      teamSize: text("team") || null,
    };
    run(
      () => saveCompany(values),
      () => toast.success("Dados da empresa salvos."),
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup className="gap-3 @3xl:grid @3xl:grid-cols-3 @3xl:items-start">
        <Field className="gap-1.5" data-invalid={nameError}>
          <FieldLabel htmlFor="company-name">Nome da empresa</FieldLabel>
          <Input
            id="company-name"
            name="company"
            maxLength={120}
            defaultValue={account.company}
            autoComplete="organization"
            aria-invalid={nameError}
          />
          {nameError && <FieldError>Digite o nome da empresa.</FieldError>}
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="company-segment">Ramo</FieldLabel>
          <NativeSelect id="company-segment" name="segment" defaultValue={account.segment}>
            {SEGMENTS.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor="company-team">Quantas pessoas usam</FieldLabel>
          <NativeSelect id="company-team" name="team" defaultValue={account.teamSize ?? ""}>
            <NativeSelectOption value="">Não informado</NativeSelectOption>
            {TEAM_SIZES.map((size) => (
              <NativeSelectOption key={size.id} value={size.id}>
                {size.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
