# SIGRA

SIGRA (Sinergia entre Inteligência e Gente, com Resultados e Automação) é um CRM em português do Brasil, feito com Next.js 16, TypeScript, Tailwind CSS v4 e shadcn/ui.

Sem conta, o site é uma demonstração: nomes, empresas, valores e contatos são fictícios, e o que você muda se perde ao
recarregar. Com conta, cada empresa tem os próprios clientes, cobranças e módulos do segmento, salvos no Supabase.
As outras telas ainda mostram dados de exemplo. O banco está descrito em [`supabase/`](supabase) e as variáveis, em
[`.env.example`](.env.example).

## O que tem

- **Painéis:** CRM, visão geral, finanças, análises, produtividade, e-commerce, escola, logística, infraestrutura,
  arquivos, pacientes, cripto, caixa (PDV) e RH.
- **Páginas:** produtos, e-mail, chat, calendário, kanban, tarefas, fatura, perfil, integrações, usuários e papéis.
- **Integrações:** Google Agenda e envio de e-mail pelo Gmail de cada pessoa (ver [`supabase/`](supabase)).
- **Entrada:** duas versões de login e de cadastro, e um passo a passo depois do cadastro (dá para pular).
- **Aparência:** tema claro e escuro, cores prontas e ajustes de layout.

O endereço principal abre a apresentação do projeto, e o botão “Ver demonstração” leva ao painel de CRM.

## Como rodar

Dentro da pasta `crm/`:

```bash
npm ci
npm run dev
```

Abra http://localhost:3000.

## Quem vê o quê

O cliente vê só os módulos do segmento que escolheu no cadastro, e o servidor recusa os outros endereços (`src/proxy.ts`). A visão de administrador abre pelo código em `/admin`; com a conta aberta, a tela e as do administrador (Erros, Feedback, Quem pagou e Lucro) ficam dentro do painel, em `/dashboard/admin`. Os modelos (Painéis e Páginas) podem ser escondidos em Configurações > Módulos. Há dois jeitos de entrar, e sem nenhum configurado ela fica fechada:

- **Login do GitHub**, liberado só para a conta do desenvolvedor (o número dela está em `src/lib/admin.ts`, em `ADMIN_GITHUB_ID`). No GitHub, criar um OAuth App (Settings > Developer settings > OAuth apps) com o endereço de retorno `https://SEU-DOMÍNIO/admin/github/retorno`, gerar um client secret e criar na Vercel, projeto `crm`, as variáveis `SIGRA_GITHUB_CLIENT_ID` e `SIGRA_GITHUB_CLIENT_SECRET`. Não precisa ligar o GitHub no Supabase. Deixe a verificação em duas etapas ligada na conta.
- **Código** da variável `SIGRA_ADMIN_CODE`. Fica até o login do GitHub ser testado no ar. Use um código longo.

Nunca coloque o segredo nem o código no repositório.

## Conferências

```bash
npm run check   # lint e formatação (Biome)
npm run build   # compila e confere os tipos
```

## Onde fica cada coisa

- `src/app/(main)/dashboard/<tela>/`: cada tela, com os componentes e os dados dela em `_components/`.
- `src/navigation/sidebar/sidebar-items.ts`: o menu lateral.
- `src/config/app-config.ts`: nome e descrição do produto.
- `src/lib/date.ts`: datas em português.

## Licença

Licença MIT, no arquivo [LICENSE](LICENSE), que precisa acompanhar as cópias do código.
