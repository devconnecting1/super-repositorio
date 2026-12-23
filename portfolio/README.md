# Portfolio

Site no ar: https://host-matheus-moraes.vercel.app

Publicado sob a [licença MIT](./LICENSE).

## Onde mudar

- **WhatsApp:** `src/config/contact.ts` (número com DDI e DDD, só dígitos).
- **Projetos:** `src/config/projects.ts` (a seção aparece quando houver o primeiro item).
- **Nome, título e descrição:** `src/config/metadata.ts`.
- **Apresentação:** `src/app/_components/introduction-section.tsx`.

## Rodar no computador

Precisa do Node.js 22.12 ou mais novo.

```bash
npm ci
npm run dev
```

## Publicação

O site está na Vercel, no projeto `matheus-moraes`, ligado ao [super-repositorio](https://github.com/devconnecting1/super-repositorio) em
**Settings > Git**, com `portfolio` como **Root Directory**. Um envio para a `main` publica o site quando algo
dentro desta pasta muda.
