"use client";

import { AuthForm } from "./auth-form";

/** Respostas de mentira, só para a demonstração: nada é enviado. */
const responder = (mensagem: string) =>
  new Promise<{ message: string }>((resolve) => setTimeout(() => resolve({ message: mensagem }), 700));

export default function Example() {
  return (
    <AuthForm
      product="Estúdio Ipê"
      onSignIn={() => responder("Demonstração: aqui você entraria no sistema.")}
      onSignUp={() => responder("Demonstração: aqui a conta seria criada.")}
      onResetPassword={() => responder("Demonstração: aqui o link seria enviado.")}
      onGoogle={() => responder("Demonstração: aqui o Google abriria.")}
    />
  );
}
