"use client";

import { type ReactNode, useState } from "react";

import { ArrowUp, Building2, Check, Minus, Plus, User, Users, UsersRound } from "lucide-react";

import { PlanTable } from "@/components/plan-table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import { MAX_FILE_BYTES } from "@/lib/files";
import type { PlanSegment } from "@/lib/plan-segments";
import { type AnyPlanId, CUSTOM_PLAN, PLAN_ADDS, PLANS, type Plan, seatsLabel } from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";

const ICONS = { essencial: User, profissional: Users, avancado: UsersRound, empresarial: Building2 };
const CARDS = [...PLANS, CUSTOM_PLAN];

const whatsappAbout = (plan: string) =>
  `${APP_CONFIG.whatsapp}?text=${encodeURIComponent(`Olá! Quero saber do plano ${plan} do SIGRA.`)}`;

interface ItemProps {
  children: ReactNode;
  icon?: typeof Check;
  detail?: string;
}

function Item({ children, icon: Icon = Check, detail }: ItemProps) {
  return (
    <li className={Icon === Minus ? "text-muted-foreground flex gap-2.5 text-sm" : "flex gap-2.5 text-sm"}>
      <Icon aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <span className="flex flex-col gap-0.5">
        <span className={detail ? "font-medium" : undefined}>{children}</span>
        {detail && <span className="text-muted-foreground text-xs leading-5">{detail}</span>}
      </span>
    </li>
  );
}

interface Line {
  text: string;
  /** O valor do plano anterior, quando este é maior. */
  before?: string;
  detail?: string;
  icon: typeof Check;
}

type Raised = "storageGb" | "photos" | "downloadGb";

/** O que cada limite maior muda no dia a dia, para quem sobe de plano. */
const DETAILS: Partial<Record<AnyPlanId, Partial<Record<Raised, string>>>> = {
  profissional: {
    storageGb: "O dobro de espaço para fotos, contratos e documentos.",
    photos: "Dá para mostrar cada cômodo do imóvel.",
    downloadGb: "Para mais gente abrindo fotos e baixando arquivos.",
  },
  avancado: {
    storageGb: "Para uma carteira maior, com mais anos de contratos e documentos.",
    photos: "Dá para mostrar uma casa grande inteira, com área de lazer e fachada.",
    downloadGb: "Para um mês com muito mais visitas às fotos e aos arquivos.",
  },
  empresarial: {
    storageGb: "O espaço é combinado pelo volume de fotos e documentos da empresa.",
    photos: "Para quem precisa mostrar mais do que os planos mostram.",
    downloadGb: "Para equipes e clientes que abrem muitas fotos e arquivos.",
  },
};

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
      detail: DETAILS[CARDS[index].id]?.[key],
      icon: before ? ArrowUp : Check,
    };
  };
  const video = plan.video
    ? { text: "1 vídeo por imóvel", detail: "Cole o link do YouTube. O vídeo não ocupa o seu espaço.", icon: ArrowUp }
    : { text: "Sem vídeo", icon: Minus };

  return [
    uploads && line("storageGb", (value) => `${value} GB para fotos e arquivos`, "Fotos e arquivos sob medida", " GB"),
    segment.photos && line("photos", (value) => `${value} fotos por imóvel`, "Fotos por imóvel sob medida"),
    // O vídeo aparece onde muda: falta no primeiro, entra no segundo e não se repete depois.
    segment.photos && plan.video !== before?.video && video,
    uploads && line("downloadGb", (value) => `${value} GB de downloads por mês`, "Downloads sob medida", " GB"),
    !before && segment.files && { text: `Arquivos de até ${sizeText(MAX_FILE_BYTES)} cada`, icon: Check },
  ].filter((item) => typeof item === "object");
}

/** A lista do cartão: os limites que mudam, o que é novo e, no primeiro, as telas do segmento. */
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
        {limits(index, segment).map((line) => (
          <Item key={line.text} icon={line.icon} detail={line.detail}>
            {line.text}
            {line.before && <span className="text-muted-foreground"> ({line.before})</span>}
          </Item>
        ))}
        {previous ? null : segment.included.map((item) => <Item key={item}>{item}</Item>)}
        {adds.items.map((item) => (
          <Item key={item.text} detail={item.detail}>
            {item.text}
          </Item>
        ))}
        {segment.charges &&
          adds.charges.map((item) => (
            <Item key={item.text} detail={item.detail}>
              {item.text}
            </Item>
          ))}
        {!segment.charges && adds.without && (
          <Item icon={Minus}>
            Sem {adds.without} em {segment.name}
          </Item>
        )}
      </ul>
    </div>
  );
}

function PlanCard({ index, segment, action }: { index: number; segment: PlanSegment; action?: ReactNode }) {
  const plan = CARDS[index];
  const adds = PLAN_ADDS[plan.id];
  const Icon = ICONS[plan.id];
  const price = "price" in plan ? plan.price : null;

  return (
    // As cinco faixas ficam alinhadas entre os cartões vizinhos.
    <li className="bg-card row-span-5 grid grid-rows-subgrid gap-y-5 rounded-xl border p-5">
      <div className="from-muted -mx-5 -mt-5 flex flex-col gap-3 rounded-t-xl bg-linear-to-b to-transparent px-5 pt-5">
        <span className="bg-background flex size-9 items-center justify-center rounded-lg border">
          <Icon aria-hidden className="size-4" />
        </span>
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
      <p className="text-muted-foreground self-end text-xs">
        {segment.charges ? (adds.chargesNote ?? adds.note) : adds.note}
      </p>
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
}: {
  segments: PlanSegment[];
  initial?: SegmentId;
  /** O botão de cada cartão. Sem um, vai o do WhatsApp. */
  actions?: Partial<Record<AnyPlanId, ReactNode>>;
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
          <PlanCard key={plan.id} index={index} segment={segment} action={actions[plan.id]} />
        ))}
      </ul>
      <PlanTable segment={segment} />
    </div>
  );
}
