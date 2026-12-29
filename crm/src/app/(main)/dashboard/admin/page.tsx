import { cookies } from "next/headers";

import type { Metadata } from "next";

import { AdminAccess, isAdminConfigured } from "@/app/(main)/admin/_components/admin-access";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PUBLIC_SEGMENTS, type SegmentId } from "@/data/segments";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import { PRESENTATION_EXIT_PATH, PRESENTATION_PATH } from "@/lib/presentation";
import { getPresentation } from "@/server/session";

import { PageTitle } from "../_components/stats";

export const metadata: Metadata = {
  title: "Administrador",
  robots: { index: false, follow: false },
};

function Presentation({ presenting }: { presenting: SegmentId | null }) {
  return (
    <section aria-labelledby="apresentar" className="bg-card flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex flex-col gap-1">
        <h2 id="apresentar" className="font-medium">
          Apresentar a um cliente
        </h2>
        <p className="text-muted-foreground text-sm">
          As telas mostram exemplos do segmento dele. Os seus dados ficam escondidos e nada é salvo.
        </p>
      </div>
      <form action={PRESENTATION_PATH} method="post" className="flex flex-col gap-3">
        <Field className="gap-1.5">
          <FieldLabel htmlFor="segmento">Segmento do cliente</FieldLabel>
          <NativeSelect id="segmento" name="segmento" defaultValue={presenting ?? "imobiliaria"} className="w-full">
            {PUBLIC_SEGMENTS.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Button type="submit">Começar apresentação</Button>
      </form>
      {presenting ? (
        <form action={PRESENTATION_EXIT_PATH} method="post">
          <Button type="submit" variant="outline" className="w-full">
            Sair da apresentação
          </Button>
        </form>
      ) : null}
    </section>
  );
}

/** O código e a apresentação, dentro do painel. A tela abre sem o código: é nela que ele é digitado. */
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const cookieStore = await cookies();
  const signedIn = isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
  const presenting = await getPresentation();

  let description = "A visão de administrador ainda não foi configurada neste site.";
  if (signedIn) description = "Você está na visão de administrador, até sair dela ou trocar de conta.";
  else if (isAdminConfigured()) description = "Digite o código para abrir as telas do administrador neste navegador.";

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Administrador" description={description} />
      <div className="flex w-full max-w-md flex-col gap-6">
        {signedIn ? (
          <>
            <Presentation presenting={presenting} />
            <p className="text-muted-foreground text-sm">
              Se você apagar a sua conta e criar de novo com o mesmo e-mail neste navegador, a visão volta sozinha.
            </p>
          </>
        ) : (
          <AdminAccess erro={erro} signedIn={signedIn} />
        )}
      </div>
    </div>
  );
}
