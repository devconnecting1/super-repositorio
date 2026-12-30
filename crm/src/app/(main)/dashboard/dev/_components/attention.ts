// O que está pedindo o dono do SIGRA: o quadro "Precisa de você" da Visão geral e o sininho dele leem daqui.
import { todayInBrazil } from "@/lib/brazil-date";
import type { DevLimits, DevOverview, ServerLimits } from "@/lib/developer";
import { nearFull, promisedBy } from "@/lib/limits";
import { PLANS } from "@/lib/plans";
import { readPanel, readServerLimits, serverSettings } from "@/server/developer";

import { counted } from "./panel";

export const MB = 1024 ** 2;
export const GB = 1024 ** 3;
export const LIMITS_PATH = "/dashboard/dev/limites";

/** Se os planos vendidos e os testes prometem mais do que o servidor aguenta. */
function overSold(limits: DevLimits, server: ServerLimits) {
  const downloadGb = Object.fromEntries(PLANS.map((plan) => [plan.id, plan.downloadGb]));
  const promised = promisedBy(limits.companies, downloadGb, todayInBrazil());
  return promised.storage > server.storage_gb * GB || promised.downloads > server.egress_gb;
}

/** O que vale olhar agora, do mais urgente ao menos. Cada item leva à tela onde se resolve. */
function pending(data: DevOverview, missing: number, server: ServerLimits, limits: DevLimits | null) {
  const items = [
    data.open_errors > 0 && {
      text: counted(data.open_errors, "erro em aberto", "erros em aberto"),
      href: "/dashboard/admin/erros",
    },
    data.late_invoices > 0 && {
      text: counted(data.late_invoices, "fatura atrasada", "faturas atrasadas"),
      href: "/dashboard/admin/assinaturas",
    },
    data.projects_stuck > 0 && {
      text: counted(data.projects_stuck, "projeto de cliente parado", "projetos de clientes parados"),
      href: "/dashboard/admin/assinaturas",
    },
    data.open_feedback > 0 && {
      text: counted(data.open_feedback, "feedback sem resposta", "feedbacks sem resposta"),
      href: "/dashboard/admin/feedback",
    },
    nearFull(data.database_bytes, server.database_mb * MB) && {
      text: "O banco está quase cheio",
      href: LIMITS_PATH,
    },
    nearFull(data.storage_bytes, server.storage_gb * GB) && {
      text: "O espaço de arquivos está quase cheio",
      href: LIMITS_PATH,
    },
    limits !== null &&
      overSold(limits, server) && {
        text: "Os planos prometem mais do que o servidor aguenta",
        href: LIMITS_PATH,
      },
    missing > 0 && {
      text: counted(missing, "chave faltando", "chaves faltando"),
      href: "/dashboard/dev/sistema",
    },
  ];
  return items.filter((item) => item !== false);
}

/** A lista pronta, a partir dos números da Visão geral. Só chamar depois de conferir o acesso (readOverview). */
export async function developerAttention(data: DevOverview) {
  const [settings, server, limits] = await Promise.all([serverSettings(), readServerLimits(), readPanel("dev_limits")]);
  const todo = pending(
    data,
    settings.filter((setting) => !setting.ready).length,
    server,
    limits.state === "ok" ? limits.data : null,
  );
  return { todo, server };
}
