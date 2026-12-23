<div align="center">
  <img src="apps/www/public/blocos.svg" alt="Logo do Blocos" width="64" height="64" />
  <h1>Blocos</h1>
  <p>Uma coleção de blocos de interface enxutos e reutilizáveis, feitos com React, Tailwind CSS e shadcn/ui.</p>
  <p>
    <a href="https://blocos-five.vercel.app">Ver os blocos</a> ·
    <a href="#instalação">Instalação</a> ·
    <a href="CONTRIBUTING.md">Contribuir</a> ·
    <a href="https://github.com/devconnecting1/super-repositorio/issues">Relatar um problema</a>
  </p>
</div>

[![Prévia do Blocos](https://blocos-five.vercel.app/readme-image.png)](https://blocos-five.vercel.app)

## Sobre

Monte painéis e aplicações com blocos que você pode instalar, editar e combinar. O catálogo tem cartões de KPI, gráficos, formulários, tabelas, listas e barras laterais, com prévia ao vivo, instruções de instalação, exemplos de uso e código-fonte na página de cada bloco.

- **O código é seu.** Os blocos são copiados para o seu projeto, então você pode mudar o que precisar.
- **Usa a sua configuração do shadcn.** Os componentes base necessários são instalados pela configuração do shadcn do seu projeto.
- **Comece com um exemplo que funciona.** Os blocos vêm com dados de amostra; os configuráveis aceitam seus próprios valores e funções.

## Instalação

Comece com um projeto React configurado para [shadcn/ui](https://ui.shadcn.com/docs/installation) e Tailwind CSS v4. Abra um bloco no [site](https://blocos-five.vercel.app) para ver as instruções de instalação e de uso.

Instale um bloco pelo endereço dele:

```bash
pnpm dlx shadcn@latest add https://blocos-five.vercel.app/r/kpi-01.json
```

Se preferir instalar pelo nome, registre o Blocos no `components.json` do seu projeto:

```json
{
  "registries": {
    "@blocos": "https://blocos-five.vercel.app/r/{name}.json"
  }
}
```

```bash
pnpm dlx shadcn@latest add @blocos/kpi-01
```

Por padrão, os arquivos do bloco vão para a pasta `blocos/` dentro do seu alias de componentes:

```tsx
import { Kpi01 } from "@/components/blocos/kpi-01";

export default function Exemplo() {
  return <Kpi01 />;
}
```

Os imports seguem os aliases do seu projeto. Arquivos de apoio, como o `flags.css` do gráfico de visitantes, vêm junto com o bloco. O pacote de interface usado por este site não é uma dependência dos blocos instalados.

## Desenvolvimento local

Use Node.js 22.18 ou mais novo e pnpm 11.15.1, como definido no `package.json`.

```bash
pnpm install
pnpm dev
```

Abra [localhost:3000](http://localhost:3000). O catálogo é gerado antes de o servidor de desenvolvimento iniciar. Depois de mudar um bloco ou o manifesto dele, rode `pnpm registry:build` de novo para atualizar o código de instalação e os metadados.

Veja o [CONTRIBUTING.md](CONTRIBUTING.md) para a estrutura do projeto, como adicionar blocos, os metadados do catálogo e as verificações. Veja [publicação](docs/deployment.md) para a exportação estática e as configurações de hospedagem.

## Contribuições

Correções de erros, melhorias de acessibilidade, documentação e blocos novos são bem-vindos. Para um bloco novo, comece com uma [issue](https://github.com/devconnecting1/super-repositorio/issues) descrevendo o caso de uso e uma referência, para combinarmos o escopo.

## Licença

O código do projeto é distribuído sob a [licença MIT](LICENSE).

O site usa a fonte [Geist](https://fonts.google.com/specimen/Geist), distribuída sob a SIL Open Font License e carregada na hora do build.
