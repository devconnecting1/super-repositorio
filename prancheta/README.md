# Prancheta

Monte páginas arrastando blocos, veja como ficam no computador, no tablet e no celular e baixe o HTML pronto.
Funciona inteiro no navegador: não tem servidor, cadastro nem banco de dados.

## O que funciona

- Editor visual: blocos, camadas, estilos por tamanho de tela, cores e fontes salvas como tokens, componentes.
- Blocos prontos e quatro modelos de página (link da bio, estúdio, cardápio e assistência técnica).
- Várias páginas, organizadas em pastas.
- Baixar a página em um arquivo HTML que funciona em qualquer hospedagem.
- Exportar e importar uma cópia de tudo.

## O que não funciona sem servidor

- Publicar em um endereço próprio, domínio, redirecionamentos e estatísticas.
- Dados dinâmicos, envio de formulários e scripts de servidor.
- Login, várias pessoas na mesma conta e histórico de versões.
- Assistente de inteligência artificial e plugins.

As páginas ficam salvas só no navegador de quem usa (IndexedDB). Limpar os dados do site apaga tudo, então
vale exportar uma cópia de vez em quando.

## Rodar

```bash
npm ci
npm run dev
npm test
npm run build
```

## Licença

Feito a partir de um editor de código aberto sob a licença MIT. O aviso de autoria original está em
[`LICENSE`](LICENSE).
