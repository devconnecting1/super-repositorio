// A busca que o app de IA usa (ferramentas "search" e "fetch"). Sem imports: o teste carrega este arquivo.

export interface SearchDoc {
  id: string;
  title: string;
  text: string;
}

const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Os que têm mais palavras do pedido primeiro; sem nenhuma, não entra. Acento e maiúscula não contam. */
export function rankDocs<Doc extends SearchDoc>(docs: readonly Doc[], query: string, limit = 20) {
  const words = [...new Set(plain(query).split(/[^\p{L}\p{N}]+/u))].filter((word) => word.length > 1);
  if (words.length === 0) return docs.slice(0, limit);
  return docs
    .map((doc, order) => {
      const title = plain(doc.title);
      const text = plain(doc.text);
      // O nome vale mais que o resto do cadastro.
      const worth = (word: string) => {
        if (title.includes(word)) return 2;
        return text.includes(word) ? 1 : 0;
      };
      const score = words.reduce((sum, word) => sum + worth(word), 0);
      return { doc, score, order };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map(({ doc }) => doc);
}
