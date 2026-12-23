"use client";

import Image from "next/image";

import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OpenInvoice } from "@/server/billing/page-data";

function copy(text: string, done: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(done),
    () => toast.error("Não consegui copiar. Selecione o texto e copie."),
  );
}

function Code({ text, label, done }: { text: string; label: string; done: string }) {
  return (
    <>
      <p className="bg-muted/50 w-full rounded-lg border p-3 font-mono text-xs break-all">{text}</p>
      <Button type="button" variant="outline" onClick={() => copy(text, done)}>
        <Copy aria-hidden data-icon="inline-start" />
        {label}
      </Button>
    </>
  );
}

function Note({ children }: { children: string }) {
  return <p className="text-muted-foreground text-center text-sm">{children}</p>;
}

/** Os quatro meios. Sem fatura (demonstração), cada um aparece explicado, sem código para pagar. */
export function PaymentMethods({ invoice }: { invoice: OpenInvoice | null }) {
  return (
    <Tabs defaultValue="pix">
      <TabsList className="w-full">
        <TabsTrigger value="pix">Pix</TabsTrigger>
        <TabsTrigger value="boleto">Boleto</TabsTrigger>
        <TabsTrigger value="cartao">Cartão</TabsTrigger>
      </TabsList>

      <TabsContent value="pix" className="flex flex-col items-center gap-3 pt-2">
        {invoice?.pix ? (
          <>
            <Image
              src={`data:image/png;base64,${invoice.pix.image}`}
              alt="QR code do Pix desta fatura"
              width={224}
              height={224}
              unoptimized
              className="rounded-lg border bg-white p-2"
            />
            <Code text={invoice.pix.code} label="Copiar Pix copia e cola" done="Pix copiado." />
          </>
        ) : (
          <Note>
            {invoice
              ? "O Pix desta fatura não está disponível agora. Use o boleto ou o cartão."
              : "Aqui aparecem o QR code e o Pix copia e cola."}
          </Note>
        )}
      </TabsContent>

      <TabsContent value="boleto" className="flex flex-col items-center gap-3 pt-2">
        {invoice?.boleto ? (
          <>
            <Code text={invoice.boleto.line} label="Copiar linha digitável" done="Linha digitável copiada." />
            {invoice.boleto.url && (
              <Button asChild variant="link">
                <a href={invoice.boleto.url} target="_blank" rel="noreferrer">
                  Abrir o boleto em PDF
                </a>
              </Button>
            )}
          </>
        ) : (
          <Note>
            {invoice
              ? "O boleto desta fatura não está disponível agora. Use o Pix ou o cartão."
              : "Aqui aparecem a linha digitável e o boleto em PDF."}
          </Note>
        )}
      </TabsContent>

      <TabsContent value="cartao" className="flex flex-col items-center gap-3 pt-2">
        <Note>Crédito e débito são digitados na página segura do Asaas. O SIGRA não vê o número do cartão.</Note>
        {invoice?.cardUrl ? (
          <Button asChild>
            <a href={invoice.cardUrl} target="_blank" rel="noreferrer">
              Pagar com crédito ou débito
            </a>
          </Button>
        ) : (
          <Button type="button" disabled>
            Pagar com crédito ou débito
          </Button>
        )}
      </TabsContent>
    </Tabs>
  );
}
