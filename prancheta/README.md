# Prancheta

Monte páginas arrastando blocos, veja como ficam no computador, no tablet e no celular e baixe o HTML pronto.
O editor funciona inteiro no navegador, sem cadastro. Quem tem uma conta liberada também publica a página
em um endereço, com formulários, usando o [Supabase](supabase/README.md).

## O que funciona

- Editor visual: blocos, camadas, estilos por tamanho de tela, cores e fontes salvas como tokens, componentes.
- Blocos prontos e quatro modelos de página (link da bio, estúdio, cardápio e assistência técnica).
- Várias páginas, organizadas em pastas.
- Baixar a página em um arquivo HTML que funciona em qualquer hospedagem.
- Exportar e importar uma cópia de tudo.
- Publicar a página em `/p/<endereço>`, com as respostas dos formulários guardadas (só contas liberadas).

## O que ainda não faz

- Domínio próprio, redirecionamentos e estatísticas.
- Dados dinâmicos e scripts de servidor.
- Cadastro aberto, várias pessoas na mesma conta e histórico de versões.
- Assistente de inteligência artificial e plugins.

As páginas ficam salvas só no navegador de quem usa (IndexedDB). Limpar os dados do site apaga tudo, então
vale exportar uma cópia de vez em quando. Para o Supabase só vai o que for publicado.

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
