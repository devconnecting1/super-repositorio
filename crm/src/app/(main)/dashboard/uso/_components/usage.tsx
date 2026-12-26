import { Progress } from "@/components/ui/progress";
import { APP_CONFIG } from "@/config/app-config";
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
}

/** Uma barra por limite. Avisa a partir de 80% e quando enche. */
function Meter({ title, description, used, total, text, full }: MeterProps) {
  if (total === null) {
    return (
      <SettingsSection title={title} description={description}>
        <p className="text-sm tabular-nums">{text(used)} em uso, sem limite no momento</p>
      </SettingsSection>
    );
  }

  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 100;
  let warning: string | null = null;
  if (percent >= 80) warning = "Quase cheio.";
  if (used >= total) warning = full;

  return (
    <SettingsSection title={title} description={description}>
      <div className="flex max-w-lg flex-col gap-2">
        <p className="text-sm tabular-nums">
          {text(used)} de {text(total)} ({percent}%)
        </p>
        <Progress
          value={percent}
          aria-label={title}
          className={warning ? "**:data-[slot=progress-indicator]:bg-destructive" : undefined}
        />
        {warning && (
          <p className="text-destructive text-sm">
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

export function Usage({ usage, photos }: { usage: PlanUsage | null; photos: boolean }) {
  if (!usage) {
    return <p className="text-muted-foreground py-5 text-sm">Não consegui medir agora. Tente de novo em instantes.</p>;
  }

  return (
    <div className="flex flex-col divide-y">
      <AutoRefresh />
      <Meter
        title="Pessoas"
        description="Contando os convites abertos."
        used={usage.people}
        total={usage.seats}
        text={people}
        full="Não cabe mais ninguém."
      />
      <Meter
        title="Fotos e arquivos"
        description="O espaço do seu plano."
        used={usage.storage_used}
        total={usage.storage_total}
        text={sizeText}
        full="Cheio: novos envios ficam bloqueados."
      />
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
