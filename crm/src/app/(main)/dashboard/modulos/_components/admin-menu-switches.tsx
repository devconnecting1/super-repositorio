"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { ADMIN_MENU_COOKIE, type AdminMenu, writeAdminMenu } from "@/lib/admin-menu";
import { setClientCookie } from "@/lib/cookie.client";

import { SettingsSection } from "../../_components/settings/settings-form";

const OPTIONS = [
  { key: "panels", label: "Painéis", hint: "CRM, Finanças, Análises e os outros modelos." },
  { key: "pages", label: "Páginas", hint: "E-mail, Chat, Kanban, Usuários e as outras." },
] as const;

/** Mostra ou esconde os modelos no menu do administrador. Muda na hora; o cliente nunca os vê. */
export function AdminMenuSwitches({ initial }: { initial: AdminMenu }) {
  const router = useRouter();
  const [menu, setMenu] = useState(initial);

  function change(next: AdminMenu) {
    setMenu(next);
    setClientCookie(ADMIN_MENU_COOKIE, writeAdminMenu(next), 365);
    router.refresh();
  }

  return (
    <SettingsSection
      title="Menu do administrador"
      description="Só você vê. Muda na hora e fica guardado neste aparelho."
    >
      <FieldGroup>
        <div className="grid gap-x-10 gap-y-4 @md/field-group:grid-cols-2">
          {OPTIONS.map(({ key, label, hint }) => (
            <Field key={key} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={`admin-menu-${key}`}>{label}</FieldLabel>
                <FieldDescription>{hint}</FieldDescription>
              </FieldContent>
              <Switch
                id={`admin-menu-${key}`}
                checked={menu[key]}
                onCheckedChange={(on) => change({ ...menu, [key]: on })}
              />
            </Field>
          ))}
        </div>
      </FieldGroup>
    </SettingsSection>
  );
}
