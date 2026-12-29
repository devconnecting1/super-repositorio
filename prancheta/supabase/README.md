# Supabase da Prancheta

Projeto `prancheta` (`xgpqxenssltdriezikmb`), plano grátis, separado do SIGRA. Ele pausa
depois de 7 dias com pouco uso; para voltar, é só restaurar no painel.

## O que existe

- `publishers`: as contas que podem publicar. Não há como se incluir pelo site.
- `pages`: as páginas no ar, uma por endereço (`/p/<endereço>`).
- `form_submissions`: o que os visitantes enviaram pelos formulários.
- `public_page` e `submit_form`: o que um visitante sem conta pode chamar.

As duas funções são `security definer` de propósito: o visitante abre uma página pelo
endereço sem poder listar as outras, e envia um formulário sem poder gravar na tabela.
O painel do Supabase avisa sobre elas; é esperado.

Limites: 30 respostas por hora e 1000 no total em cada página, 8 KB por resposta,
3 MB por página.

## Liberar uma conta

1. No painel, em **Authentication > Users > Add user**, crie o usuário com senha e marque a
   confirmação automática do e-mail.
2. No **SQL Editor**, troque o e-mail e rode:

```sql
insert into public.publishers (user_id)
select id from auth.users where email = 'voce@exemplo.example';
```

Para retirar, apague a linha de `publishers`: as páginas da conta saem do ar na hora.

Convém também desligar **Authentication > Sign In / Providers > Allow new users to sign up**.
Mesmo ligado, uma conta nova não publica nada.
