"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

import { Search, UserRound } from "lucide-react";

import { sampleClients } from "@/app/(main)/dashboard/clientes/_components/data";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { MODULES } from "@/data/modules";
import type { ProductId } from "@/data/products";
import type { Segment } from "@/data/segments";
import { clientMenu, clientUrls } from "@/lib/access";
import { useAccount } from "@/lib/account-context.client";
import type { AdminMenu } from "@/lib/admin-menu";
import { matchesPerson } from "@/lib/people";
import { useSegment, useTeamSize } from "@/lib/segment-choice.client";
import { searchable } from "@/lib/utils";
import { settingsItems } from "@/navigation/sidebar/settings-items";
import { chosenGroups, type NavGroup, type NavMainItem, sidebarItems } from "@/navigation/sidebar/sidebar-items";
import { findPeople } from "@/server/search-actions";

/** Quantas pessoas aparecem de uma vez; para as outras é só digitar mais. */
const PEOPLE_SHOWN = 8;

type Person = { id: string; name: string; phone: string };

type SearchItem = {
  id: string;
  group: string;
  label: string;
  url: string;
  icon?: NavMainItem["icon"];
  disabled?: boolean;
  newTab?: boolean;
};

const sidebarGroupLabels = new Set(sidebarItems.flatMap((group) => (group.label ? [group.label] : [])));

function getSubItemGroup(groupLabel: string | undefined, itemTitle: string) {
  return sidebarGroupLabels.has(itemTitle) ? (groupLabel ?? "Outros") : itemTitle;
}

function toSearchItems(groups: NavGroup[]): SearchItem[] {
  return groups.flatMap((group) =>
    group.items.flatMap((item) => {
      if (item.subItems) {
        return item.subItems.map((sub) => ({
          id: sub.id,
          group: getSubItemGroup(group.label, item.title),
          label: sub.title,
          url: sub.url,
          icon: item.icon,
          disabled: sub.disabled,
          newTab: sub.newTab,
        }));
      }
      return [
        {
          id: item.id,
          group: group.label ?? "Outros",
          label: item.title,
          url: item.url,
          icon: item.icon,
          disabled: item.disabled,
          newTab: item.newTab,
        },
      ];
    }),
  );
}

function getAvailableItems(items: SearchItem[]) {
  return items.filter((item) => !item.disabled && !item.url.includes("coming-soon"));
}

/** Na visão de cliente, a busca lista só as telas do segmento. */
function getClientItems(
  segment: Segment,
  teamSize: string | null,
  hidden?: string[],
  products?: ProductId[],
): SearchItem[] {
  const menu = clientMenu(segment, teamSize, hidden, products);
  const urls = clientUrls(segment, teamSize, hidden, products);
  const toItems = (names: string[], group: string) =>
    names.map((name) => ({ id: name, group, label: name, url: MODULES[name]?.url ?? "", icon: MODULES[name]?.icon }));

  return [
    ...toItems(menu.core, "Seu segmento"),
    ...toItems(menu.extras, "Também inclui"),
    ...settingsItems
      .flatMap((group) => group.items)
      .filter((item) => !item.needs || urls.has(item.needs) || !!segment.internal)
      .map(({ id, title, url, icon }) => ({ id, group: "Configurações", label: title, url, icon })),
  ];
}

/** Na visão de administrador, o menu completo sem o que foi escondido; o segmento do desenvolvedor entra na frente. */
function getAdminItems(segment: Segment, choice: AdminMenu): SearchItem[] {
  const searchItems = toSearchItems(chosenGroups(choice));
  if (!segment.internal) return searchItems;
  const own = [...segment.menu, ...segment.extras].map((name) => ({
    id: name,
    group: segment.name,
    label: name,
    url: MODULES[name]?.url ?? "",
    icon: MODULES[name]?.icon,
  }));
  const shown = new Set(own.map((item) => item.url));
  return [...own, ...searchItems.filter((item) => !shown.has(item.url))];
}

/** Os cadastros da empresa, lidos quando a busca abre. Sem conta ou na apresentação, os exemplos. */
function usePeople(open: boolean, segment: Segment) {
  const presentation = useAccount()?.presentation;
  const [people, setPeople] = React.useState<Person[] | "erro" | null>(null);

  React.useEffect(() => {
    if (!open) return;
    if (presentation) return setPeople(sampleClients(segment));
    let current = true;
    findPeople()
      .then((found) => current && setPeople(found ?? sampleClients(segment)))
      .catch(() => current && setPeople("erro"));
    return () => {
      current = false;
    };
  }, [open, segment, presentation]);

  return people;
}

function emptyText(people: Person[] | "erro" | null) {
  if (people === null) return "Buscando…";
  if (people === "erro") return "Não consegui buscar os cadastros. Feche e abra a busca de novo.";
  return "Nada encontrado.";
}

function groupBy(items: SearchItem[]) {
  const groups = [...new Set(items.map((item) => item.group))];
  return groups.map((group) => ({
    group,
    items: items.filter((item) => item.group === group),
  }));
}

export function SearchDialog({ isAdmin, adminMenu }: { readonly isAdmin: boolean; readonly adminMenu: AdminMenu }) {
  const segment = useSegment();
  const teamSize = useTeamSize();
  const account = useAccount();
  const items = isAdmin
    ? getAdminItems(segment, adminMenu)
    : getClientItems(segment, teamSize, account?.hiddenModules, account?.products);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const router = useRouter();
  const people = usePeople(open, segment);

  // A busca é feita aqui, e não pelo componente: assim ignora acento e acha pedaço de telefone.
  const term = searchable(query);
  const screens = term
    ? items.filter((item) => searchable(`${item.group} ${item.label}`).includes(term))
    : getAvailableItems(items);
  const found =
    term.length >= 2 && Array.isArray(people) ? people.filter((person) => matchesPerson(person, query)) : [];

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) setQuery("");
  };

  const handleSelect = (item: SearchItem) => {
    if (item.disabled) return;
    handleOpenChange(false);
    if (item.newTab) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    } else {
      router.push(item.url);
    }
  };

  const renderGroups = (items: SearchItem[]) =>
    groupBy(items).map(({ group, items: groupItems }, index) => (
      <React.Fragment key={group}>
        {index > 0 && <CommandSeparator />}
        <CommandGroup heading={group}>
          {groupItems.map((item) => (
            <CommandItem
              disabled={item.disabled}
              key={`${group}-${item.id}`}
              value={`${item.group} ${item.label}`}
              onSelect={() => handleSelect(item)}
            >
              <span className="flex min-w-0 items-center gap-2">
                {item.icon && <item.icon />}
                <span className="truncate">{item.label}</span>
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      </React.Fragment>
    ));

  return (
    <>
      <Button
        onClick={() => handleOpenChange(true)}
        variant="link"
        className="text-muted-foreground px-0! font-normal hover:no-underline"
      >
        <Search data-icon="inline-start" />
        Buscar
        <kbd className="bg-muted inline-flex h-5 items-center gap-1 rounded border px-1.5 text-[10px] font-medium select-none max-sm:hidden">
          <span className="text-xs">⌘</span>J
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        description="Busque uma tela ou uma pessoa pelo nome ou telefone."
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder="Nome, telefone ou tela…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>{term.length >= 2 ? emptyText(people) : "Nada encontrado."}</CommandEmpty>
            {found.length > 0 && (
              <CommandGroup heading={segment.menu[1]}>
                {found.slice(0, PEOPLE_SHOWN).map((person) => (
                  <CommandItem
                    key={person.id}
                    value={`pessoa-${person.id}`}
                    onSelect={() => {
                      handleOpenChange(false);
                      router.push(`/dashboard/clientes/${person.id}`);
                    }}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <UserRound />
                      <span className="truncate">{person.name}</span>
                    </span>
                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">{person.phone}</span>
                  </CommandItem>
                ))}
                {found.length > PEOPLE_SHOWN && (
                  <p className="text-muted-foreground px-2 py-1.5 text-xs">
                    Mais {found.length - PEOPLE_SHOWN}. Digite mais para achar.
                  </p>
                )}
              </CommandGroup>
            )}
            {found.length > 0 && screens.length > 0 && <CommandSeparator />}
            {renderGroups(screens)}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
