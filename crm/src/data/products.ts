/** Os produtos do SIGRA que a empresa escolhe no cadastro. O banco aceita os mesmos (migração produtos). */
export const PRODUCT_IDS = ["crm", "caixa"] as const;

export type ProductId = (typeof PRODUCT_IDS)[number];

/** Quem já tinha conta antes da escolha continua só com o CRM. */
export const DEFAULT_PRODUCTS: ProductId[] = ["crm"];

/** A tela da Caixa de Entrada no painel. Abre para qualquer conta; só entra no menu de quem escolheu o produto. */
export const INBOX = { name: "Caixa de Entrada", path: "/dashboard/caixa" };

export const PRODUCTS: { id: ProductId; name: string; hint: string; about: string; soon?: boolean }[] = [
  {
    id: "crm",
    name: "CRM",
    hint: "Clientes, vendas, agenda e cobranças.",
    about:
      "Organiza o relacionamento com quem compra de você: cadastro de clientes, funil de vendas, agenda, tarefas, cobranças e as telas do seu ramo. Já dá para usar.",
  },
  {
    id: "caixa",
    name: INBOX.name,
    hint: "As conversas da empresa num lugar só.",
    soon: true,
    about:
      "Vai juntar num lugar só as mensagens de WhatsApp, Instagram, Messenger, e-mail e outros canais, para a equipe responder sem deixar ninguém esperando. Está em construção: a conexão com os canais ainda não funciona.",
  },
];

/** O que veio do banco, só com os produtos que existem. Vazio ou estranho vale o CRM. */
export function readProducts(value: unknown): ProductId[] {
  const chosen = Array.isArray(value) ? PRODUCT_IDS.filter((id) => value.includes(id)) : [];
  return chosen.length > 0 ? chosen : DEFAULT_PRODUCTS;
}
