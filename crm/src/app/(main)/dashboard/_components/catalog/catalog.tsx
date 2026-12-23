"use client";

import { type FormEvent, useState } from "react";

import { Pencil, Plus, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatCurrency, parseAmount } from "@/lib/utils";

import { ModuleHeader } from "../module-header";
import { CATALOGS, type CatalogItem, type CatalogKind, sampleItems } from "./data";

/** O formato da tela de Produtos, para o cardápio, os serviços e os planos. */
export function Catalog({ kind }: { kind: CatalogKind }) {
  const config = CATALOGS[kind];
  const [items, setItems] = useState<CatalogItem[]>(() => sampleItems(kind));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  // null: formulário fechado. "new": incluindo. Item: editando.
  const [editing, setEditing] = useState<CatalogItem | "new" | null>(null);

  const visible = items.filter(
    (item) => (!category || item.category === category) && item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function save(saved: CatalogItem) {
    setItems((list) =>
      list.some((item) => item.id === saved.id)
        ? list.map((item) => (item.id === saved.id ? saved : item))
        : [saved, ...list],
    );
    setEditing(null);
    setQuery("");
    setCategory("");
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <ModuleHeader title={config.title} description={`${config.description} Nada é salvo.`} chooseSegment={false}>
        <Button onClick={() => setEditing("new")}>
          <Plus aria-hidden data-icon="inline-start" />
          Novo {config.noun}
        </Button>
      </ModuleHeader>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search aria-hidden className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Buscar"
            placeholder="Buscar"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        <NativeSelect aria-label="Categoria" value={category} onChange={(event) => setCategory(event.target.value)}>
          <NativeSelectOption value="">Todas</NativeSelectOption>
          {config.categories.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {item}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">Nada encontrado.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id} className="bg-card flex flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.category}
                    {item.detail && ` · ${config.detailLabel}: ${item.detail}`}
                  </p>
                </div>
                <p className="shrink-0 text-sm tabular-nums">{formatCurrency(item.price)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2">
                <Badge variant={item.active ? "secondary" : "outline"}>{item.active ? config.on : config.off}</Badge>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setItems((list) =>
                        list.map((other) => (other.id === item.id ? { ...other, active: !other.active } : other)),
                      )
                    }
                  >
                    Marcar {(item.active ? config.off : config.on).toLowerCase()}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Editar ${item.name}`}
                    onClick={() => setEditing(item)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ItemForm
          kind={kind}
          item={editing === "new" ? null : editing}
          nextId={Math.max(0, ...items.map((item) => item.id)) + 1}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </div>
  );
}

function ItemForm({
  kind,
  item,
  nextId,
  onClose,
  onSave,
}: {
  kind: CatalogKind;
  item: CatalogItem | null;
  nextId: number;
  onClose: () => void;
  onSave: (item: CatalogItem) => void;
}) {
  const config = CATALOGS[kind];
  const [errors, setErrors] = useState<{ name?: boolean; price?: boolean }>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const price = parseAmount(text("price"));
    const invalid = { name: !text("name"), price: !(price > 0) };
    setErrors(invalid);
    if (invalid.name || invalid.price) return;

    onSave({
      id: item?.id ?? nextId,
      active: item?.active ?? true,
      name: text("name"),
      category: text("category"),
      detail: text("detail"),
      price,
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? `Editar ${config.noun}` : `Novo ${config.noun}`}</DialogTitle>
          <DialogDescription>Vale até você sair da tela. Nada é salvo.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field className="gap-1.5" data-invalid={errors.name}>
              <FieldLabel htmlFor="item-name">Nome</FieldLabel>
              <Input
                id="item-name"
                name="name"
                autoComplete="off"
                defaultValue={item?.name}
                aria-invalid={errors.name}
              />
              {errors.name && <FieldError>Digite o nome.</FieldError>}
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="item-category">Categoria</FieldLabel>
              <NativeSelect id="item-category" name="category" defaultValue={item?.category ?? config.categories[0]}>
                {config.categories.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {option}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor="item-detail">{config.detailLabel}</FieldLabel>
              <Input
                id="item-detail"
                name="detail"
                autoComplete="off"
                defaultValue={item?.detail}
                placeholder={config.detailExample}
              />
            </Field>
            <Field className="gap-1.5" data-invalid={errors.price}>
              <FieldLabel htmlFor="item-price">Preço (R$)</FieldLabel>
              <Input
                id="item-price"
                name="price"
                inputMode="decimal"
                autoComplete="off"
                defaultValue={item ? String(item.price).replace(".", ",") : ""}
                placeholder="0,00"
                aria-invalid={errors.price}
              />
              {errors.price && <FieldError>Digite um preço maior que zero.</FieldError>}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit">{item ? "Salvar" : "Adicionar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
