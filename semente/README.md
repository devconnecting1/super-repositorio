# Semente

Gerador de formas abstratas a partir de uma semente. São 45 famílias de formas, ajuste fino da geometria e exportação em SVG ou PNG.

Tudo roda no navegador, sem conta e sem chave.

## O que dá pra fazer

Marcas abstratas, símbolos geométricos, padrões e desenhos de linha. Comece por uma semente, sorteie variações ou ajuste cada controle.

- **45 famílias de formas**, entre curvas, laços, radiais, geometria e texturas.
- **Cinco estilos:** contorno, cheio, linha dupla, fita e tracejado.
- **Controles ao vivo** de frequência, detalhe, fase, distorção, traço, cores e pontas das linhas.
- **Composição** com camadas, espaçamento, cópias giradas, proporção e sobreposição.
- **Resultados repetíveis** pela semente e pelos ajustes salvos.
- **Links que restauram** o desenho e as opções de exportação.
- **SVG para baixar ou copiar** e PNG até 4096 × 4096.
- **Fundo transparente** ou a cor de fundo escolhida, nos dois formatos.
- **Tema claro e escuro.** No escuro o desenho é branco sobre preto; no claro, preto sobre branco. Cores escolhidas no painel são mantidas.

## Como usar

1. Escolha uma **Família** no painel.
2. Digite uma **Semente** ou clique em **Sortear**.
3. Ajuste **Forma**, **Acabamento** e **Composição**.
4. Abra **Exportar** para copiar o link, copiar o SVG ou baixar em SVG ou PNG.

Com **Manter família** em **Sim**, o sorteio fica na família atual. **Restaurar** volta ao desenho e aos ajustes iniciais.

Arraste o cabeçalho do painel para movê-lo. Clique nele para recolher e no ícone para abrir de novo.

## Famílias

| Grupo     | Quantidade | Famílias                                                                                                                                                                                                                          |
| --------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Curvas    | 9          | Lissajous, Espirógrafo, Espiral, Redemoinho, Harmonógrafo, Roseta, Órbita, Estrela suave, Polígono suave                                                                                                                          |
| Laços     | 3          | Nó, Trama, Coroa de laços                                                                                                                                                                                                         |
| Radiais   | 9          | Cata-vento, Losangos, Estrela, Raios de sol, Raios, Disco fendido, Faixas radiais, Ramos suaves, Flor vazada                                                                                                                      |
| Geometria | 20         | Emblema, Em camadas, Anéis deslocados, Pontilhado, Crescentes, Leque de curvas, Perfurado, Motivos em arco, Módulos, Unidos, Painéis, Elástico, Deslocado, Recorte, Anel de polígonos, Cruz, Degraus, Treliça, Favo de mel, Cubos |
| Texturas  | 4          | Anéis, Disco de linhas, Contas, Arte com linhas                                                                                                                                                                                   |

Os dois primeiros controles de forma mudam de nome conforme a família. Na Espiral são **Voltas** e **Braços**; na Treliça, **Grades giradas** e **Densidade da grade**. Nos links eles se chamam sempre `frequency` e `detail`.

## Links

Todos os ajustes ficam no endereço: semente, família, estilo, geometria, cores, composição, tamanho do PNG e transparência. Os nomes dos parâmetros são em inglês, para continuar valendo para links antigos.

```text
/?seed=girassol&family=cubes
```

O que faltar no link vem da semente. Valores inválidos voltam ao padrão ou são limitados ao intervalo aceito.

As formas saem de curvas matemáticas, grades, polígonos e curvas de Bézier. Formas parecidas podem aparecer para outra pessoa: um desenho gerado aqui não é garantido como único.

## Rodar no seu computador

Precisa de Node.js 22.12 ou mais novo.

```bash
cd semente
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000).

| Comando                | O que faz                               |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Sobe o servidor de desenvolvimento      |
| `npm run build`        | Gera o site pronto na pasta `out/`      |
| `npm run lint`         | Confere o código com Oxlint             |
| `npm run format:check` | Confere a formatação sem mudar arquivos |
| `npm run fix`          | Corrige o que der e formata             |

## Publicação

O build é um site estático. Na Vercel, basta um projeto ligado a este repositório com **Root Directory** igual a `semente`; o `vercel.json` já traz o resto. O endereço público fica em `src/app/_lib/site.ts`, e os endereços antigos redirecionam pelo `vercel.json`.

## Código

```text
src/app/
├── _components/   Desenho, painel, tema e sincronia com o endereço
├── _lib/          Famílias, geradores, sementes, exportação e endereço
├── layout.tsx     Fonte e informações da página
└── page.tsx       Página
```

Para criar uma família nova, defina o nome, os controles e os intervalos em `_lib/families.ts`, escreva o gerador e registre em `_lib/generators/index.ts`.

## Licença

[MIT](LICENSE).
