import { Button } from "@/components/ui/button";
import type { OpenInvoice } from "@/server/billing/page-data";

/** Cartão e boleto são pagos na página da Stripe. Sem fatura (demonstração), o botão fica desligado. */
export function PaymentMethods({ invoice }: { invoice: OpenInvoice | null }) {
  return (
    <div className="flex flex-col items-start gap-2">
      {invoice?.payUrl ? (
        <Button asChild>
          <a href={invoice.payUrl} target="_blank" rel="noreferrer">
            Pagar fatura
          </a>
        </Button>
      ) : (
        <Button type="button" disabled>
          Pagar fatura
        </Button>
      )}
      <p className="text-muted-foreground text-sm">
        Abre a página segura da Stripe, com cartão ou boleto. O SIGRA não vê o número do cartão.
      </p>
    </div>
  );
}
