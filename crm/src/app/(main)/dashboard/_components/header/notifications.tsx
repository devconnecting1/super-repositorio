// O sininho do topo. Não guarda aviso nenhum: mostra o que está pendente agora, e o item some quando é resolvido.
import { unstable_rethrow } from "next/navigation";

import { developerAttention } from "@/app/(main)/dashboard/dev/_components/attention";
import { ADMIN_PATH } from "@/lib/admin-menu";
import { summarizeNotices } from "@/lib/notifications";
import { isMine, todayDetail, todayHref } from "@/lib/today";
import { getDeveloperAccess, readOverview } from "@/server/developer";
import { reportWarning } from "@/server/errors/watch";
import { requireAccount } from "@/server/session";
import { loadDay } from "@/server/today";

import { type BellView, NotificationBell } from "./notification-bell";

const FAILED: BellView = {
  count: 0,
  sections: [],
  note: { text: "Não consegui ler os avisos agora. Tente de novo em instantes." },
};

export async function Notifications() {
  let view = FAILED;
  try {
    view = await readView();
  } catch (error) {
    // Redirecionamentos do Next seguem o caminho deles; o resto não pode derrubar o painel por causa do sininho.
    unstable_rethrow(error);
    reportWarning("sininho: não consegui ler os avisos", error);
  }
  return <NotificationBell {...view} readAt={Date.now()} />;
}

async function readView(): Promise<BellView> {
  const developer = await getDeveloperAccess();
  if (developer === "liberado") return developerView();
  if (developer === "falta-codigo") {
    const note = { text: "Digite o código de administrador para ver os avisos do SIGRA.", href: ADMIN_PATH };
    return { count: 0, sections: [], note };
  }
  return companyView();
}

/** O mesmo do resumo "Hoje" do Início. Quem entrou por convite vê o que é dele, como no Início. */
async function companyView(): Promise<BellView> {
  const [account, day] = await Promise.all([requireAccount(), loadDay()]);
  const items = account.role === "member" ? day.todo.filter((item) => isMine(item, account.userId)) : day.todo;
  const { count, groups, stale } = summarizeNotices(items);
  return {
    count,
    stale,
    sections: groups.map((group) => ({
      id: group.id,
      title: group.title,
      urgent: group.id === "atrasado",
      rest: group.rest,
      items: group.items.map((item) => ({
        key: item.key,
        title: item.name,
        detail: todayDetail(item),
        href: todayHref(item, day.agendaPath),
      })),
    })),
  };
}

/** Na conta do desenvolvedor, o sininho é o quadro "Precisa de você" da Visão geral. */
async function developerView(): Promise<BellView> {
  const panel = await readOverview();
  if (panel.state !== "ok") return FAILED;
  const { todo } = await developerAttention(panel.data);
  const items = todo.map((item) => ({ key: item.text, title: item.text, href: item.href }));
  return {
    count: items.length,
    sections: items.length > 0 ? [{ id: "atencao", title: "Precisa de você", rest: 0, items }] : [],
  };
}
