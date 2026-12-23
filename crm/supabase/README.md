# Banco do SIGRA

Projeto `sigra` no Supabase (São Paulo). As tabelas ficam em `migrations/`; o nome de cada arquivo começa
com a versão registrada no banco, para a mesma mudança não ser aplicada duas vezes.

- Cada conta nova ganha a própria empresa (gatilho em `auth.users`).
- Todas as tabelas têm RLS: uma empresa não lê nem altera linhas de outra.
- Mudança no banco é sempre uma migração nova. Não edite uma que já foi aplicada.

Para o cadastro funcionar para qualquer pessoa, em Authentication do painel do Supabase:

1. **Sign In / Providers > Email:** desligar "Confirm email" enquanto não houver um servidor de e-mail próprio.
   O envio padrão do Supabase só entrega para a equipe do projeto.
2. **URL Configuration:** Site URL `https://host-sigra.vercel.app`.

## Mensalidade do SIGRA

`subscriptions` e `invoices` guardam o que cada empresa paga pelo sistema (`charges` é outra coisa: as cobranças
da empresa aos clientes dela). A empresa só lê; quem grava é o servidor. Com 7 dias de atraso ela só lê os
próprios dados e, com 30, só a tela de pagamento. Nada é apagado.

Os planos e preços ficam em `src/lib/plans.ts`. No Empresarial não há preço na tela: o valor combinado é
lançado em `/admin/assinaturas` e fica em `agreed_prices`, que a empresa só lê. Para trocar quem já assinou
entre Essencial e Profissional, mude o valor da assinatura no painel do Asaas: a tela segue o valor cobrado.

Para ligar a cobrança:

1. Criar a conta no [Asaas](https://www.asaas.com) (a de testes é separada) e cadastrar uma chave Pix.
2. Na Vercel, projeto `crm`: `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN`.
3. No Asaas, criar o webhook de cobranças para `https://host-sigra.vercel.app/api/asaas/webhook`,
   com o mesmo token.
4. Ao trocar a chave de teste pela real, apagar as assinaturas de teste:
   `delete from public.invoices; delete from public.subscriptions;`
