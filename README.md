# super-repositorio

Os projetos de Matheus Moraes num lugar só, cada um na sua pasta.

| Pasta | Projeto | No ar |
| --- | --- | --- |
| [`portfolio/`](portfolio) | Portfólio pessoal | https://matheus-moraes-chi.vercel.app |
| [`blocos/`](blocos) | Blocos de interface para shadcn/ui | https://blocos-five.vercel.app |

Cada pasta é independente: tem as próprias bibliotecas, o próprio arquivo de versões e a própria licença.
Os comandos de cada projeto rodam dentro da pasta dele.

## Publicação

Cada pasta é um projeto separado na Vercel, com o **Root Directory** igual ao nome da pasta. O `vercel.json`
de cada uma tem um `ignoreCommand`, então um envio para a `main` só publica o projeto que mudou.

## Projeto novo

1. Crie uma pasta com o nome do projeto.
2. Coloque nela um `vercel.json` com o mesmo `ignoreCommand` das outras pastas.
3. Na Vercel, crie um projeto ligado a este repositório e escolha a pasta em **Root Directory**.

Este repositório é público. Não coloque senhas, chaves nem dados de clientes.
