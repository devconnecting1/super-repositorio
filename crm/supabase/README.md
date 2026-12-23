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
