# Como contribuir com o Blocos

Contribuições podem melhorar um bloco existente, corrigir um problema de instalação, deixar o site mais acessível ou adicionar um bloco novo e útil. Mantenha cada pull request focado em uma mudança só.

Para um bloco novo ou um redesenho grande, me chame antes no [WhatsApp](https://wa.me/5521974699723) com o caso de uso, a categoria pretendida e uma referência ou um rascunho. Confira os blocos existentes para não repetir trabalho.

## Primeiros passos

Faça um fork do repositório, clone o seu fork e crie uma branch:

```bash
git clone https://github.com/SEU_USUARIO/super-repositorio.git
cd super-repositorio/blocos
git switch -c feat/seu-bloco
pnpm install
pnpm dev
```

Use Node.js 22.18 ou mais novo e pnpm 11.15.1. O site de desenvolvimento roda em `http://localhost:3000`. O site estático atual não precisa de variáveis de ambiente.

## Estrutura do projeto

```text
apps/www/
  scripts/                       Geração do catálogo e reescrita de imports
  src/app/                       Rotas do site, metadados e imagens de compartilhamento
  src/components/                Componentes do site
  src/features/                  Galeria, filtros e painéis de instalação
  src/registry/components/         Componentes: um diretório por componente
  src/registry/blocks/
    kpi/kpi-01/
      kpi-01.tsx                 Componente instalável
      registry-item.json         Metadados do bloco e lista de arquivos
    charts/chart-02/
      chart-02.tsx
      example.tsx                Prévia no site, dados de amostra e código de uso
      flags.css                  Arquivo de apoio que acompanha este bloco
      registry-item.json
  registry.json                  Catálogo de origem, gerado
  public/r/                      JSON público do catálogo, gerado e ignorado pelo Git
packages/blocks-ui/
  src/components/                Componentes shadcn compartilhados usados pelo site
```

O site usa o preset Base UI Nova. Os dois arquivos `components.json` do workspace direcionam o que o shadcn adiciona para `packages/blocks-ui`.

## Adicionando um bloco

### 1. Crie o componente

Crie uma pasta em `apps/www/src/registry/blocks/<categoria>/<id-do-bloco>/`. Use um ID sequencial livre, como `kpi-11` ou `chart-09`; os IDs são únicos entre todas as categorias.

Exporte um componente React nomeado, por exemplo `Kpi11`. Blocos que dependem de dados devem recebê-los por props tipadas. Coloque os dados de amostra e a montagem da demonstração num `example.tsx` ao lado, com uma exportação padrão `Example`. Blocos estáticos, que renderizam sem props, não precisam desse arquivo.

A galeria, a página de detalhes e a prévia em iframe usam o `example.tsx` quando ele existe. A aba Uso lê o mesmo arquivo e troca o import do componente pelo caminho instalado. Deixe o exemplo autossuficiente, com os dados de amostra dentro dele. Não o liste em `files` no manifesto: só o componente reutilizável e os arquivos de apoio necessários são instalados.

- Combine os componentes shadcn existentes e importe-os direto de `@blocos/blocks-ui/components/...`.
- Importe `cn` do pacote `cn` quando precisar.
- Use Lucide para ícones e Tailwind CSS v4 para estilos.
- Use os tokens do tema para superfícies, textos e bordas. Cores de destaque ficam restritas ao bloco.
- Mantenha os dados de amostra no `example.tsx`, separados do componente instalável e das integrações da aplicação.
- Exponha dados e comportamentos úteis por props tipadas. Não dê a entender que dados de amostra estão ligados a um serviço real.
- Adicione `"use client"` só quando o componente precisar de recursos do navegador.
- Deixe rotas do site, molduras da galeria e interface de instalação fora do código do bloco.
- Escreva os textos visíveis em português do Brasil e formate números, moedas e datas com `pt-BR`.

Se precisar de outro componente shadcn, adicione a partir da raiz do repositório:

```bash
pnpm dlx shadcn@latest add <componente> --cwd apps/www
```

Antes, confira se ele já não está instalado. Não mude o componente compartilhado só para estilizar uma prévia; componha ou estilize a partir do bloco.

### 2. Adicione o manifesto

Crie o `registry-item.json` ao lado do componente:

```json
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "kpi-11",
  "type": "registry:block",
  "title": "Indicador de exemplo",
  "description": "Uma descrição curta do que o bloco mostra.",
  "categories": ["kpi"],
  "dependencies": ["cn"],
  "registryDependencies": ["card"],
  "files": [
    {
      "path": "kpi-11.tsx",
      "type": "registry:component"
    }
  ],
  "meta": {
    "order": 230,
    "component": "Kpi11",
    "preview": {
      "colSpan": 1,
      "rowSpan": 1,
      "lazy": false
    }
  }
}
```

Troque as dependências do exemplo pelas que o bloco realmente importa.

| Campo                       | Significado                                                                                                                                                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                      | Precisa ser igual à pasta do bloco e ao ID público de instalação.                                                                                                                            |
| `categories`                | A primeira entrada é o ID da categoria na galeria. Os IDs disponíveis são `kpi`, `charts`, `forms`, `tables`, `lists` e `navigation`.                                                        |
| `dependencies`              | Pacotes npm importados pelo código instalado, como `cn`, `lucide-react` ou `recharts`.                                                                                                       |
| `registryDependencies`      | Componentes shadcn de que o bloco precisa, como `card`, `badge` ou `progress`.                                                                                                               |
| `files`                     | Caminhos relativos a este manifesto. Liste primeiro o `.tsx` do componente instalável. Inclua todo arquivo de apoio necessário depois da instalação.                                         |
| `meta.component`            | A exportação React nomeada que é instalada. Usada nas prévias e no uso quando não há `example.tsx`.                                                                                          |
| `meta.order`                | Inteiro opcional, zero ou maior. Valores menores aparecem primeiro; empates são ordenados pelo ID. Sem valor, o bloco vai para o fim. Os valores atuais deixam espaço para inserções.        |
| `meta.preview.colSpan`      | Largura de 1, 2 ou 3 colunas da galeria. O padrão é 1.                                                                                                                                       |
| `meta.preview.rowSpan`      | Inteiro positivo que controla a altura na galeria. O padrão é 1.                                                                                                                             |
| `meta.preview.iframe`       | Renderiza a prévia num iframe próprio. O padrão é `false`.                                                                                                                                   |
| `meta.preview.lazy`         | Adia a prévia da página inicial até ela estar perto da tela. O padrão é `false`. Usa a posição real na tela, não a ordem.                                                                    |
| `meta.preview.mobileHeight` | Altura mínima opcional, em pixels CSS, de uma prévia adiada no layout de uma coluna. Inteiro de pelo menos 256; sem ele, a altura vem do `rowSpan`. Defina quando o espaço padrão for curto. |

Prévias em uma coluna têm altura mínima de 256px e crescem quando o conteúdo é maior. A grade usa a largura do próprio contêiner: duas colunas a partir de 38rem e três a partir de 58rem. Com várias colunas, as linhas ficam fixas em 252px, com 12px de intervalo: duas linhas somam 516px. Os valores de linhas e colunas valem só no layout de várias colunas. A grade densa pode encaixar blocos posteriores em espaços vazios, então a posição na tela nem sempre segue a ordem do código.

O `PreviewFrame` usa CSS para os limites de largura, o espaçamento e a centralização. Ele não mede nem redimensiona o conteúdo com JavaScript. Prévias de uma coluna e de detalhes crescem naturalmente; prévias de várias colunas mantêm a altura de linha definida. Dê `rowSpan` suficiente a blocos altos para caberem com o texto no tamanho normal. Os metadados de prévia controlam layout e carregamento; não adicione ajustes de `maxWidth` ou `scale` por bloco. Use container queries dentro de blocos responsivos.

Defina `meta.preview.lazy` como `true` em prévias interativas pesadas, como gráficos Recharts, tabelas de dados e formulários. Deixe textos, ícones e visualizações só com CSS carregando direto, em qualquer categoria. Prévias adiadas começam a carregar 400px antes de entrar na tela e continuam montadas durante a rolagem. O observador também cuida das prévias já visíveis no início, inclusive em resultados filtrados e posições da grade densa. No celular, o espaço reservado tem altura mínima baseada no `rowSpan`, ou no `mobileHeight` quando informado; conteúdo maior ainda pode crescer. As páginas de detalhes renderizam as prévias normalmente. O catálogo gerado da página inicial mantém os imports diretos no servidor e os adiados num módulo de Client Component separado.

Um bloco que ocupa duas colunas não precisa de largura fixa própria. Mantenha o componente responsivo e use os metadados de prévia para o tamanho na galeria.

Cada prévia adiada tem seu próprio limite de erro em volta do Suspense. Se o import ou a renderização falhar, aparece um quadro “Prévia indisponível” com link para os detalhes do bloco, mantendo o espaço reservado e o resto da galeria funcionando.

### 3. Inclua os arquivos de apoio

Para uma folha de estilo ou outro arquivo copiado junto, use `registry:file` com um destino explícito:

```json
{
  "path": "example.css",
  "type": "registry:file",
  "target": "@components/blocos/example.css"
}
```

Mantenha os imports relativos válidos depois da instalação e evite nomes de arquivo que sobrescrevam os de outro bloco. Liste os pacotes npm no manifesto e também nas dependências do workspace.

### 4. Gere o catálogo

```bash
pnpm registry:build
```

A tarefa:

1. Encontra os manifestos de cada bloco e valida os metadados e os caminhos.
2. Ordena os blocos por `meta.order` e depois por ID.
3. Escreve `apps/www/registry.json`, `apps/www/public/r/registry.json` e o catálogo da galeria.
4. Gera os JSON instaláveis com a CLI do shadcn.
5. Troca os imports do workspace por imports portáveis `@/components/ui/...` e define o destino padrão em `@components/blocos`.

Não edite à mão o JSON gerado nem o `src/features/gallery/catalog.ts`. Faça commit das mudanças do catálogo de origem junto com o componente e o manifesto. Os arquivos em `public/r/` são ignorados e gerados de novo na publicação.

O catálogo público é plano: `/r/registry.json` e `/r/<id-do-bloco>.json`. As pastas de categoria só organizam o código. O índice público lista os arquivos sem o código; o JSON de cada item traz o código instalável.

## Adicionando um componente

Cada componente fica em `apps/www/src/registry/components/<nome>/`, com:

- `component.json`: título em português, nome em inglês, grupo, descrição, quando usar, largura da prévia (1 ou 2), ordem e origem.
- `example.tsx`: a prévia do site e o código da aba Uso, com dados fictícios brasileiros.
- `<nome>.tsx`: só para os componentes do Blocos (`"origin": "blocos"`). Ele entra no registro público, então declare em `registryDependencies` e `dependencies` tudo o que o arquivo importa.

Componentes que já existem no shadcn/ui usam `"origin": "shadcn"` e não têm arquivo próprio: instale o oficial em `packages/blocks-ui` e escreva só o exemplo. Os grupos são `acoes`, `formularios`, `dados`, `avisos`, `camadas` e `navegacao`. Depois rode `pnpm registry:build`.

## Conferindo suas mudanças

Rode as verificações antes de abrir um pull request:

```bash
pnpm lint
pnpm format:check
pnpm build
```

O `pnpm build` gera o catálogo antes de exportar o site.

A formatação e o lint rodam da raiz do repositório para todos os workspaces. Use `pnpm format` para formatar, `pnpm lint:fix` para as correções automáticas ou `pnpm fix` para os dois. Revise o diff e deixe mudanças sem relação fora do seu PR.

Em mudanças de blocos, confira também:

- A galeria e `/blocks/<id-do-bloco>` aparecem direito no celular e no computador.
- O filtro de categorias, o tamanho da prévia e os painéis de instalação, uso e código estão certos.
- A navegação pelo teclado e os nomes acessíveis funcionam nos controles.
- Dados vazios, textos longos e valores configuráveis não quebram o layout.
- Os temas claro e escuro funcionam com o bloco instalado em outro projeto.
- Um projeto shadcn novo consegue instalar o item local:

```bash
pnpm dlx shadcn@latest add http://localhost:3000/r/kpi-11.json
```

Confirme que os componentes, os pacotes npm e os arquivos de apoio são resolvidos. Use os JSON gerados para instalar; instalar direto do código no GitHub pula a troca de imports.

## Pull requests

Use um título descritivo, como `feat: adiciona bloco de progresso de meta` ou `fix: evita que os rótulos do gráfico vazem`.

Explique o problema, o comportamento resultante e o que você verificou. Inclua capturas de tela em mudanças visuais e um link de referência quando o desenho for adaptado de outra fonte. Aponte dependências novas e por que são necessárias. Só afirme que verificou o que realmente verificou.

Deixe fora do PR formatação, atualização de pacotes e arquivos gerados sem relação. Preserve a atribuição devida e não envie materiais que você não tem permissão para distribuir.

## Fontes e licenças

O código do projeto usa a [licença MIT](LICENSE), e as contribuições são feitas sob essa licença.

O site usa a fonte Geist, sob a SIL Open Font License, carregada na hora do build. As imagens de compartilhamento usam a fonte padrão do gerador de imagens do Next.js. Não inclua fontes do site nos itens do catálogo.

## Dúvidas

Me chame no [WhatsApp](https://wa.me/5521974699723) com contexto suficiente para reproduzir o problema ou discutir o bloco proposto.
