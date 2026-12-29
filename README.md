# super-repositorio

Os projetos de Matheus Moraes num lugar só, cada um na sua pasta.

| Pasta | Projeto | No ar |
| --- | --- | --- |
| [`portfolio/`](portfolio) | Portfólio pessoal | https://host-matheus-moraes.vercel.app |
| [`blocos/`](blocos) | Blocos de interface para shadcn/ui | https://host-blocos.vercel.app |
| [`crm/`](crm) | SIGRA, CRM em português | https://host-sigra.vercel.app |
| [`semente/`](semente) | Semente, gerador de formas em SVG e PNG | https://host-semente.vercel.app |
| [`prancheta/`](prancheta) | Prancheta, editor visual de páginas que roda no navegador | https://host-prancheta.vercel.app |
| [`video/`](video) | Vídeos de apresentação, gerados em código | não vai para a Vercel |

Cada pasta é independente: tem as próprias bibliotecas, o próprio arquivo de versões e a própria licença.
Os comandos de cada projeto rodam dentro da pasta dele.

## Publicação

Cada pasta é um projeto separado na Vercel, com o **Root Directory** igual ao nome da pasta. O `vercel.json`
de cada uma tem um `ignoreCommand`, então um envio para a `main` só publica o projeto que mudou.
A regra compara com a última publicação que deu certo daquele projeto e busca esse commit quando ele não
veio na cópia rasa da Vercel (que traz só os 10 últimos).

Para publicar vários pull requests de uma vez, junte todos numa branch local, um commit de merge para cada,
teste o conjunto e mande para a `main` num envio só: a Vercel publica uma vez só. Os projetos que não
mudaram aparecem como cancelados, sem construir. As prévias de branch ficam desligadas nos cinco projetos.

## Conferências automáticas

Ficam em [`.github/`](.github) e rodam no GitHub Actions:

| Arquivo | O que faz |
| --- | --- |
| `workflows/projetos.yml` | Lint, formatação e build de cada projeto que mudou; pasta nova entra sozinha |
| `workflows/blocos-instalacao.yml` | Instala os 23 blocos num projeto novo e compila, com o registro deste código e com o do site |
| `workflows/video.yml` | Monta o MP4 quando a pasta `video/` muda, ou quando você pedir |
| `workflows/seguranca.yml` | CodeQL a cada envio e toda segunda; revisão de bibliotecas novas nos pull requests |
| `dependabot.yml` | Pull requests semanais com versões novas das bibliotecas e das Actions |

O portfólio e o Blocos usam Oxlint e Oxfmt, e o SIGRA usa Biome, no lugar de ESLint e Prettier: fazem o mesmo trabalho e já vinham configurados.

## Projeto novo

1. Crie uma pasta com o nome do projeto, com `package.json` e o arquivo de versões (`package-lock.json` ou `pnpm-lock.yaml`).
2. No `package.json`, deixe os scripts `lint`, `format:check` e `build`: as conferências rodam os que existirem.
3. Coloque na pasta um `vercel.json` com o mesmo `ignoreCommand` das outras.
4. Na Vercel, crie um projeto ligado a este repositório e escolha a pasta em **Root Directory**.

Este repositório é público. Não coloque senhas, chaves nem dados de clientes.
