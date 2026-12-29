"use client";

import { type ReactNode, useState } from "react";

import { cn } from "cn";
import { ArrowUp, Building2, Check, Minus, Plus, User, Users, UsersRound } from "lucide-react";

import { PlanTable } from "@/components/plan-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import { MAX_FILE_BYTES } from "@/lib/files";
import type { PlanSegment } from "@/lib/plan-segments";
import {
  type AnyPlanId,
  CUSTOM_PLAN,
  PLAN_ADDS,
  PLANS,
  type Plan,
  type PlanId,
  SPACE_ON_SITE,
  seatsLabel,
} from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";

const ICONS = { essencial: User, profissional: Users, avancado: UsersRound, empresarial: Building2 };
const CARDS = [...PLANS, CUSTOM_PLAN];

const whatsappAbout = (plan: string) =>
  `${APP_CONFIG.whatsapp}?text=${encodeURIComponent(`Olá! Quero saber do plano ${plan} do SIGRA.`)}`;

interface ItemProps {
  children: ReactNode;
  icon?: typeof Check;
}

function Item({ children, icon: Icon = Check }: ItemProps) {
  return (
    <li className={Icon === Minus ? "text-muted-foreground flex gap-2.5 text-sm" : "flex gap-2.5 text-sm"}>
      <Icon aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </li>
  );
}

interface Line {
  text: string;
  /** O valor do plano anterior, quando este é maior. */
  before?: string;
  icon: typeof Check;
}

type Raised = "storageGb" | "photos" | "downloadGb";

/** Os limites que este plano tem de diferente do anterior. No primeiro, todos; o que se repete fica de fora. */
function limits(index: number, segment: PlanSegment): Line[] {
  const plan: Omit<Plan, "price"> = CARDS[index];
  const before: Omit<Plan, "price"> | undefined = CARDS[index - 1];
  // Fotos e arquivos só aparecem para o segmento que envia algum.
  const uploads = segment.files || segment.photos;
  const line = (key: Raised, text: (value: number) => string, custom: string, unit = ""): Line | false => {
    const value = plan[key];
    if (before && value === before[key]) return false;
    const old = before?.[key];
    return {
      text: value === null ? custom : text(value),
      before: value !== null && old ? `antes ${old}${unit}` : undefined,
      icon: before ? ArrowUp : Check,
    };
  };
  const video = plan.video ? { text: "1 vídeo por imóvel", icon: ArrowUp } : { text: "Sem vídeo", icon: Minus };

  return [
    SPACE_ON_SITE &&
      uploads &&
      line("storageGb", (value) => `${value} GB para fotos e arquivos`, "Fotos e arquivos sob medida", " GB"),
    segment.photos && line("photos", (value) => `${value} fotos por imóvel`, "Fotos por imóvel sob medida"),
    // O vídeo aparece onde muda: falta no primeiro, entra no segundo e não se repete depois.
    segment.photos && plan.video !== before?.video && video,
    SPACE_ON_SITE &&
      uploads &&
      line("downloadGb", (value) => `${value} GB de downloads por mês`, "Downloads sob medida", " GB"),
    !before && segment.files && { text: `Arquivos de até ${sizeText(MAX_FILE_BYTES)} cada`, icon: Check },
  ].filter((item) => typeof item === "object");
}

/** A lista do cartão: só os limites que mudam e o que é novo. As telas do ramo ficam no bloco "Em todos os planos". */
function Items({ index, segment }: { index: number; segment: PlanSegment }) {
  const plan = CARDS[index];
  const previous = CARDS[index - 1];
  const adds = PLAN_ADDS[plan.id];

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 border-b pb-3 text-sm font-medium">
        {previous ? <Plus aria-hidden className="size-4" /> : null}
        {previous ? `Tudo do ${previous.name}, e mais:` : "Neste plano:"}
      </p>
      <ul className="flex flex-col gap-2.5">
        {previous ? null : <Item>Todas as telas do seu ramo</Item>}
        {limits(index, segment).map((line) => (
          <Item key={line.text} icon={line.icon}>
            {line.text}
            {line.before && <span className="text-muted-foreground"> ({line.before})</span>}
          </Item>
        ))}
        {adds.items.map((item) => (
          <Item key={item}>{item}</Item>
        ))}
        {segment.charges && adds.charges.map((item) => <Item key={item}>{item}</Item>)}
      </ul>
    </div>
  );
}

/** A letra pequena do pé. Sem a tela Cobranças, o que o plano não traz é dito aqui, e não na lista do que ele soma. */
function footnote(id: AnyPlanId, segment: PlanSegment) {
  const adds = PLAN_ADDS[id];
  if (segment.charges) return adds.chargesNote ?? adds.note;
  return adds.without ? `Em ${segment.name} não há ${adds.without}.` : adds.note;
}

interface PlanCardProps {
  index: number;
  segment: PlanSegment;
  action?: ReactNode;
  recommended: boolean;
}

function PlanCard({ index, segment, action, recommended }: PlanCardProps) {
  const plan = CARDS[index];
  const Icon = ICONS[plan.id];
  const price = "price" in plan ? plan.price : null;

  return (
    // As cinco faixas ficam alinhadas entre os cartões vizinhos.
    <li
      className={cn(
        "bg-card row-span-5 grid grid-rows-subgrid gap-y-5 rounded-xl border p-5",
        recommended && "border-primary ring-primary ring-1",
      )}
    >
      <div className="from-muted -mx-5 -mt-5 flex flex-col gap-3 rounded-t-xl bg-linear-to-b to-transparent px-5 pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="bg-background flex size-9 items-center justify-center rounded-lg border">
            <Icon aria-hidden className="size-4" />
          </span>
          {recommended && <Badge>Recomendado</Badge>}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-medium tracking-tight">{plan.name}</h3>
          <p className="text-muted-foreground text-sm">{plan.summary}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="flex items-baseline gap-1">
          <span className="text-3xl font-medium tracking-tight tabular-nums">
            {price === null ? "Sob consulta" : formatCurrency(price)}
          </span>
          {price !== null && <span className="text-muted-foreground text-sm">/mês</span>}
        </p>
        <p className="bg-muted w-fit rounded-full px-2.5 py-1 text-xs font-medium">{seatsLabel(plan.id)}</p>
      </div>
      <div className="flex flex-col">
        {action ?? (
          <Button asChild variant="outline" className="w-full">
            <a href={whatsappAbout(plan.name)} target="_blank" rel="noreferrer">
              Falar no WhatsApp
            </a>
          </Button>
        )}
      </div>
      <Items index={index} segment={segment} />
      <p className="text-muted-foreground self-end text-xs">{footnote(plan.id, segment)}</p>
    </li>
  );
}

/**
 * Os quatro planos lado a lado. Com mais de um segmento, a pessoa escolhe o dela e a lista muda junto.
 * O pai precisa ser um @container.
 */
export function PlanCards({
  segments,
  initial,
  actions = {},
  recommended,
}: {
  segments: PlanSegment[];
  initial?: SegmentId;
  /** O botão de cada cartão. Sem um, vai o do WhatsApp. */
  actions?: Partial<Record<AnyPlanId, ReactNode>>;
  /** O plano em destaque, para quem ainda está escolhendo. */
  recommended?: PlanId;
}) {
  const [chosen, setChosen] = useState(initial);
  const segment = segments.find((item) => item.id === chosen) ?? segments[0];

  return (
    <div className="flex flex-col gap-4">
      {segments.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Label htmlFor="plans-segment" className="text-muted-foreground">
            Ver o que entra para
          </Label>
          <NativeSelect
            id="plans-segment"
            value={segment.id}
            onChange={(event) => setChosen(event.target.value as SegmentId)}
          >
            {segments.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      )}
      <ul className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
        {CARDS.map((plan, index) => (
          <PlanCard
            key={plan.id}
            index={index}
            segment={segment}
            action={actions[plan.id]}
            recommended={plan.id === recommended}
          />
        ))}
      </ul>
      <section aria-labelledby="todos-os-planos" className="bg-card flex flex-col gap-4 rounded-xl border p-5">
        <h3 id="todos-os-planos" className="text-sm font-medium">
          Em todos os planos
        </h3>
        <ul className="grid gap-2.5 @xl:grid-cols-2 @4xl:grid-cols-3">
          {segment.included.map((item) => (
            <Item key={item}>{item}</Item>
          ))}
        </ul>
      </section>
      <PlanTable segment={segment} />
    </div>
  );
}
