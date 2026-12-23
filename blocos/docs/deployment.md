# Publicação

O Blocos usa a exportação estática do Next.js. O resultado inclui o site, as imagens de compartilhamento e o JSON público do catálogo. Não precisa de um servidor Next.js.

## Gerar e testar

Na raiz do repositório:

```bash
pnpm build
pnpm start
```

O build gera o catálogo antes de o Next.js exportar o site para `apps/www/out`. O `pnpm start` serve o que já foi exportado com o Wrangler; ele não faz um build. Usa `pnpm dlx` para rodar o Wrangler.

As duas imagens de compartilhamento têm 1200 × 630. Depois da exportação, o `scripts/publish-og-image.mjs` também copia a imagem para `out/og-image.png`, para download direto.

A rota `/readme-image.png` gera a mesma composição em 2400 × 1260 para o README, então ela se atualiza a cada build sem guardar uma imagem no repositório. O layout compartilhado fica em `src/lib/social-image.tsx`.

## Vercel

O site em produção é publicado pela Vercel a partir da branch `main`. O Blocos fica na pasta `blocos/` do [super-repositorio](https://github.com/devconnecting1/super-repositorio), então o projeto na Vercel usa `blocos` como **Root Directory**. O `vercel.json` dessa pasta define o resto, e só publica de novo quando algo dentro dela muda:

| Ajuste              | Valor            |
| ------------------- | ---------------- |
| Comando de instalar | `pnpm install`   |
| Comando de build    | `pnpm run build` |
| Pasta de saída      | `apps/www/out`   |

Ele também define os tipos de conteúdo das rotas sem extensão (`/icon`, `/apple-icon`, `/opengraph-image` e `/twitter-image`).

Se o endereço do site mudar, atualize `apps/www/src/lib/site.ts`, `apps/www/scripts/generate-registry.mjs`, o README e este arquivo.

## Cloudflare Workers Builds

Também dá para publicar na Cloudflare:

| Ajuste              | Valor                                                  |
| ------------------- | ------------------------------------------------------ |
| Pasta raiz          | `blocos`                                               |
| Comando de build    | `pnpm run build`                                       |
| Comando de publicar | `npx wrangler deploy --config apps/www/wrangler.jsonc` |

A configuração em `apps/www/wrangler.jsonc` serve `./out`, relativo ao próprio arquivo. O nome do Worker precisa ser igual ao do projeto na Cloudflare. Mantenha o caminho da configuração no comando de publicar.

## Conferir uma publicação

Confira estes endereços depois de publicar:

- `/`: galeria e filtros.
- `/blocks/kpi-01`: prévia, instalação, uso e código.
- `/r/registry.json`: índice completo do catálogo, sem `content` nos arquivos.
- `/r/kpi-01.json`: item instalável, com código e dependências.
- `/r/chart-02.json`: gráfico de visitantes, com o arquivo `flags.css`.
- `/opengraph-image` e `/twitter-image`: imagens de compartilhamento.
- `/readme-image.png`: prévia em alta resolução usada no README.
- `/sitemap.xml` e `/robots.txt`: metadados para buscadores.

Para testar o catálogo de ponta a ponta, instale um item num projeto shadcn novo:

```bash
pnpm dlx shadcn@latest add https://blocos-five.vercel.app/r/kpi-01.json
```
