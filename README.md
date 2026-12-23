# Portfolio

Site no ar: https://matheus-moraes-chi.vercel.app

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

O site está na Vercel, no projeto `matheus-moraes`. Para cada mudança ir ao ar sozinha, o projeto precisa
estar ligado a este repositório em **Settings > Git**; depois disso, cada envio para a `main` publica o site.
