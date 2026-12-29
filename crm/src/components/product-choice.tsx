"use client";

import { CircleHelp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PRODUCTS, type ProductId } from "@/data/products";

/** CRM, Caixa de Entrada ou os dois, com um "?" que explica cada um. */
export function ProductChoice({
  values,
  onChange,
  notice = true,
}: {
  values: ProductId[];
  onChange: (values: ProductId[]) => void;
  /** Aviso na própria tela. No cadastro fica desligado: lá o aviso aparece ao continuar. */
  notice?: boolean;
}) {
  return (
    <FieldSet>
      <FieldLegend className="sr-only">Produtos do SIGRA</FieldLegend>
      <FieldDescription>Marque um ou os dois.</FieldDescription>
      <div className="grid gap-2 sm:grid-cols-2">
        {PRODUCTS.map((product) => (
          // O "?" fica fora do rótulo para não marcar a caixa junto.
          <div key={product.id} className="relative">
            <FieldLabel htmlFor={`product-${product.id}`} className="h-full">
              <Field orientation="horizontal">
                <Checkbox
                  id={`product-${product.id}`}
                  checked={values.includes(product.id)}
                  onCheckedChange={(checked) => {
                    const next = checked === true ? [...values, product.id] : values.filter((id) => id !== product.id);
                    onChange(PRODUCTS.map((item) => item.id).filter((id) => next.includes(id)));
                  }}
                />
                <FieldContent className="pr-8">
                  <FieldTitle>
                    {product.name}
                    {product.soon && <Badge variant="outline">Em breve</Badge>}
                  </FieldTitle>
                  <FieldDescription>{product.hint}</FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`O que é ${product.name}?`}
                  className="text-muted-foreground absolute top-1.5 right-1.5"
                >
                  <CircleHelp aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="p-3">
                <p className="font-medium">{product.name}</p>
                <p className="text-muted-foreground leading-6">{product.about}</p>
              </PopoverContent>
            </Popover>
          </div>
        ))}
      </div>
      {/* Só avisa: a escolha continua sendo da pessoa. */}
      {notice && (
        <p role="status" className="bg-muted/50 rounded-lg border p-3 text-sm empty:hidden">
          {values.length === 1 && values[0] === "caixa"
            ? "A Caixa de Entrada ainda não funciona. Marque também o CRM para já usar o SIGRA."
            : ""}
        </p>
      )}
    </FieldSet>
  );
}
