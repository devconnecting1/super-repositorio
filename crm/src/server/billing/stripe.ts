// Conversa com a Stripe (https://docs.stripe.com/api). Só o servidor usa: a chave nunca vai para o navegador.
// Serve à conta do SIGRA (mensalidade) e à conta de cada empresa (cobranças aos clientes dela).
import Stripe from "stripe";

import { brazilDay } from "@/lib/brazil-date";

export function stripeClient(apiKey: string) {
  return new Stripe(apiKey, { appInfo: { name: "SIGRA" }, maxNetworkRetries: 1, timeout: 10_000 });
}

/** Chave de teste ou de área restrita: nenhum dinheiro de verdade entra. */
export const isTestKey = (apiKey: string) => /^(sk|rk)_test_/.test(apiKey);

export const toCents = (value: number) => Math.round(value * 100);
export const fromCents = (amount: number) => amount / 100;

/** O dia no Brasil de um momento da Stripe, que manda segundos desde 1970. */
export const stripeDay = (seconds: number) => brazilDay(new Date(seconds * 1000));

/** Só guarda endereço https da própria Stripe, que é o que a tela vai abrir. */
export function stripeUrl(url: string | null | undefined) {
  if (!url || !URL.canParse(url)) return "";
  const { protocol, hostname, href } = new URL(url);
  return protocol === "https:" && /(^|\.)stripe\.com$/.test(hostname) ? href : "";
}

/** O objeto não existe (mais) nesta conta. */
export function isMissing(error: unknown) {
  return error instanceof Stripe.errors.StripeError && error.code === "resource_missing";
}

/** A recusa que ajuda a pessoa a resolver; o resto é genérico. */
export function explainStripe(error: unknown) {
  if (error instanceof Stripe.errors.StripeAuthenticationError) {
    return "A Stripe não aceitou a chave. Crie outra e ligue a conta de novo.";
  }
  if (error instanceof Stripe.errors.StripePermissionError) {
    return "A chave não tem permissão para isso. Libere as permissões na Stripe.";
  }
  if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "amount_too_small") {
    return "O valor é menor que o mínimo que a Stripe aceita.";
  }
  if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "email_invalid") {
    return "A Stripe não aceitou o e-mail. Confira e tente de novo.";
  }
  return "Não consegui falar com a Stripe. Tente de novo em instantes.";
}
