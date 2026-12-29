import {
  Camera,
  Globe,
  Mail,
  MessageCircle,
  MessagesSquare,
  Music2,
  Send,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

type Channel = { name: string; icon: LucideIcon; text: string; status?: string };

// Ícones genéricos, sem o logotipo das marcas. Cada canal só vira "no ar" quando estiver ligado de verdade.
const CHANNELS: Channel[] = [
  { name: "WhatsApp", icon: MessageCircle, text: "Pela conexão oficial da Meta, sem programas paralelos." },
  { name: "Instagram", icon: Camera, text: "Mensagens do Direct da conta profissional." },
  { name: "Messenger", icon: MessagesSquare, text: "Mensagens da página da empresa no Facebook." },
  { name: "E-mail", icon: Mail, text: "O e-mail da empresa na mesma fila das outras conversas." },
  { name: "Chat no seu site", icon: Globe, text: "Quem visita o site pergunta ali mesmo." },
  { name: "Telegram", icon: Send, text: "Conversas do atendimento da empresa no Telegram." },
  { name: "Mercado Livre", icon: ShoppingBag, text: "Perguntas dos anúncios e mensagens depois da venda." },
  { name: "TikTok", icon: Music2, text: "Mensagens da conta empresarial verificada." },
  {
    name: "Shopee",
    icon: Store,
    text: "Hoje a Shopee não libera o chat para sistemas novos no Brasil.",
    status: "Depende da Shopee",
  },
];

export function ChannelList() {
  return (
    <section aria-labelledby="canais-titulo" className="flex scroll-mt-6 flex-col gap-5" id="canais">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs font-medium">Canais</p>
        <h2 className="text-xl leading-7 tracking-tight text-pretty" id="canais-titulo">
          O cliente escolhe por onde falar. A equipe responde de um lugar só.
        </h2>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CHANNELS.map((channel) => (
          <li key={channel.name} className="bg-card flex gap-3 rounded-xl border p-4">
            <span className="bg-background flex size-9 shrink-0 items-center justify-center rounded-lg border">
              <channel.icon aria-hidden className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-medium">{channel.name}</h3>
                <Badge variant="outline">{channel.status ?? "Em breve"}</Badge>
              </div>
              <p className="text-muted-foreground text-sm leading-6">{channel.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
