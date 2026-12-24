import type { Metadata } from "next";

import { DeadLink, NewPasswordForm, type RecoveryLink } from "../../_components/new-password-form";
import { PasswordScreen } from "../../_components/password-screen";

// O endereço desta tela leva o código do e-mail: fora das buscas e sem repassar o endereço para outros sites.
export const metadata: Metadata = {
  title: "Criar senha nova",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Params = Record<string, string | string[] | undefined>;

function readLink({ token_hash: token, type, code }: Params): RecoveryLink | null {
  if (typeof token === "string" && type === "recovery") return { kind: "token", value: token };
  if (typeof code === "string") return { kind: "code", value: code };
  return null;
}

export default async function NewPasswordPage({ searchParams }: { searchParams: Promise<Params> }) {
  const link = readLink(await searchParams);

  return (
    <PasswordScreen title="Criar senha nova" description="Escolha a senha que você vai usar para entrar.">
      {link ? <NewPasswordForm link={link} /> : <DeadLink message="Este link venceu ou já foi usado. Peça outro." />}
    </PasswordScreen>
  );
}
