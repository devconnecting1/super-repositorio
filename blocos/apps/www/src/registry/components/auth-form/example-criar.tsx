"use client";

import { AuthForm } from "./auth-form";

export default function Example() {
  return (
    <AuthForm
      defaultMode="criar"
      onSignIn={() => ({ message: "Demonstração: nada foi enviado." })}
      onSignUp={() => ({ error: "Demonstração: esse e-mail já tem conta." })}
    />
  );
}
