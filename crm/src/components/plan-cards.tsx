"use client";

import { type ReactNode, useState } from "react";

import { ArrowUp, Building2, Check, Minus, Plus, User, Users, UsersRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { APP_CONFIG } from "@/config/app-config";
import type { SegmentId } from "@/data/segments";
import { MAX_FILE_BYTES } from "@/lib/files";
import type { PlanSegment } from "@/lib/plan-segments";
import {
  type AnyPlanId,
  BACKUP_DAYS,
  CUSTOM_PLAN,
  PLAN_ADDS,
  PLANS,
  type Plan,
  RECORDS_GB,
  seatsLabel,
} from "@/lib/plans";
import { sizeText } from "@/lib/storage";
import { formatCurrency } from "@/lib/utils";

const ICONS = { essencial: User, profissional: Users, avancado: UsersRound, empresarial: Building2 };
const CARDS = [...PLANS, CUSTOM_PLAN];

const whatsappAbout = (plan: string) =>
  `${APP_CONFIG.whatsapp}?text=${encodeURIComponent(`Olá! Quero saber do plano ${plan} do SIGRA.`)}`;

function Item({ children, icon: Icon = Check }: { children: ReactNode; icon?: typeof Check }) {
  return (
    <li className={Icon === Minus ? "text-muted-foreground flex gap-2.5 text-sm" : "flex gap-2.5 text-sm"}>
      <Icon aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </li>
  );
}

/** Os limites do primeiro plano, que os outros herdam. */
function baseLimits(segment: PlanSegment) {
  const plan = PLANS[0];
  // Fotos e arquivos só aparecem para o segmento que envia algum.
  const uploads = segment.files || segment.photos;
  return [
    uploads && `${plan.storageGb} GB para fotos e arquivos`,
    segment.photos && `Até ${plan.photos} fotos por imóvel`,
    uploads && `${plan.downloadGb} GB de downloads por mês`,
    segment.files && `Arquivos de até ${sizeText(MAX_FILE_BYTES)} cada`,
    `Até ${RECORDS_GB} GB de cadastros e histórico`,
    `Cópia de segurança todo dia, guardada por ${BACKUP_DAYS} dias`,
    `Desempenho ${plan.performance.toLowerCase()}`,
  ].filter((line) => typeof line === "string");
}

/** O que melhora do plano anterior para este, com o valor de antes. */
function raisedLimits(index: number, segment: PlanSegment) {
  // O Empresarial é combinado: a linha dele já diz isso.
  if (index === 0 || index >= PLANS.length) return [];
  const plan: Plan = PLANS[index];
  const before: Plan = PLANS[index - 1];
  const uploads = segment.files || segment.photos;
  return [
    uploads &&
      plan.storageGb !== before.storageGb &&
      `Fotos e arquivos: de ${before.storageGb} para ${plan.storageGb} GB`,
    segment.photos && plan.photos !== before.photos && `Fotos por imóvel: de ${before.photos} para ${plan.photos}`,
    segment.photos && plan.video && !before.video && "1 vídeo por imóvel, pelo link do YouTube",
    uploads &&
      plan.downloadGb !== before.downloadGb &&
      `Downloads por mês: de ${before.downloadGb} para ${plan.downloadGb} GB`,
    plan.performance !== before.performance &&
      `Desempenho: de ${before.performance.toLowerCase()} para ${plan.performance.toLowerCase()}`,
  ].filter((line) => typeof line === "string");
}

/** A lista do cartão: no primeiro, tudo o que o segmento tem; nos outros, o que melhora e o que é novo. */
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
        {previous ? null : [...baseLimits(segment), ...segment.included].map((item) => <Item key={item}>{item}</Item>)}
        {raisedLimits(index, segment).map((item) => (
          <Item key={item} icon={ArrowUp}>
            {item}
          </Item>
        ))}
        {adds.items.map((item) => (
          <Item key={item}>{item}</Item>
        ))}
        {segment.charges && adds.charges.map((item) => <Item key={item}>{item}</Item>)}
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
    </div>
  );
}
