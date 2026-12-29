import Link from "next/link";

import { Progress } from "@/components/ui/progress";
import { APP_CONFIG } from "@/config/app-config";
import { BILLING_PATH } from "@/lib/billing";
import { MAX_FILE_BYTES } from "@/lib/files";
import { nearFull, percentOf } from "@/lib/limits";
import { sizeText } from "@/lib/storage";
import type { PlanUsage } from "@/server/usage";

import { SettingsSection } from "../../_components/settings/settings-form";
import { AutoRefresh } from "./auto-refresh";

interface MeterProps {
  title: string;
  description: string;
  used: number;
  /** null: o plano não limita. */
  total: number | null;
  text: (value: number) => string;
  /** O que acontece quando enche. */
  full: string;
  /** Sem vermelho nem "Quase cheio", para o que é normal estar cheio. */
  quiet?: boolean;
}

/** Uma barra por limite. Avisa a partir de 80% e quando enche. */
function Meter({ title, description, used, total, text, full, quiet = false }: MeterProps) {
  if (total === null) {
    return (
      <SettingsSection title={title} description={description}>
        <p className="text-sm tabular-nums">{text(used)} em uso, sem limite no momento</p>
      </SettingsSection>
    );
  }

  const percent = Math.min(100, percentOf(used, total));
  let warning: string | null = null;
  if (!quiet && nearFull(used, total)) warning = "Quase cheio.";
  if (used >= total) warning = full;
  const alarm = warning !== null && !quiet;

  return (
    <SettingsSection title={title} description={description}>
      <div className="flex max-w-lg flex-col gap-2">
        <p className="text-sm tabular-nums">
          {text(used)} de {text(total)} ({percent}%)
        </p>
        <Progress
          value={percent}
          aria-label={title}
          className={alarm ? "**:data-[slot=progress-indicator]:bg-destructive" : undefined}
        />
        {warning && (
          <p className={alarm ? "text-destructive text-sm" : "text-muted-foreground text-sm"}>
            {warning}{" "}
            <a href={APP_CONFIG.whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              Mudar de plano pelo WhatsApp
            </a>
          </p>
        )}
      </div>
    </SettingsSection>
  );
}

const people = (count: number) => (count === 1 ? "1 pessoa" : `${count} pessoas`);
const photosText = (count: number) => (count === 1 ? "1 foto" : `${count} fotos`);

interface UsageProps {
  usage: PlanUsage | null;
  /** "Plano Profissional", "Teste grátis até..."; null quando não deu para saber. */
  plan: string | null;
  files: boolean;
  photos: boolean;
}

export function Usage({ usage, plan, files, photos }: UsageProps) {
  if (!usage) {
    return <p className="text-muted-foreground py-5 text-sm">Não consegui medir agora. Tente de novo em instantes.</p>;
  }

  return (
    <div className="flex flex-col divide-y">
      <AutoRefresh />
      {plan && (
        <SettingsSection title="De onde vêm os limites" description="O que vale para a sua empresa agora.">
          <p className="text-sm">
            {plan} ·{" "}
            <Link href={BILLING_PATH} prefetch={false} className="underline underline-offset-4">
              Ver a assinatura
            </Link>
          </p>
        </SettingsSection>
      )}
      <Meter
        title="Pessoas"
        description="Contando os convites abertos."
        used={usage.people}
        total={usage.seats}
        text={people}
        full="Todas as vagas estão em uso."
        quiet
      />
      <Meter
        title="Fotos e arquivos"
        description="O espaço do seu plano."
        used={usage.storage_used}
        total={usage.storage_total}
        text={sizeText}
        full="Cheio: novos envios ficam bloqueados."
      />
      {files && (
        <SettingsSection title="Cada arquivo" description="O tamanho máximo de um envio.">
          <p className="text-sm">Até {sizeText(MAX_FILE_BYTES)}.</p>
        </SettingsSection>
      )}
      {photos && (
        <>
          <Meter
            title="Fotos por imóvel"
            description="O imóvel que tem mais fotos."
            used={usage.most_photos}
            total={usage.photo_limit}
            text={photosText}
            full="Esse imóvel não aceita mais fotos."
          />
          <SettingsSection title="Vídeos" description="1 por imóvel, pelo link do YouTube.">
            <p className="text-sm tabular-nums">
              {usage.video_allowed
                ? `${usage.videos === 1 ? "1 imóvel" : `${usage.videos} imóveis`} com vídeo`
                : "O vídeo vem a partir do plano Profissional."}
            </p>
          </SettingsSection>
        </>
      )}
    </div>
  );
}
