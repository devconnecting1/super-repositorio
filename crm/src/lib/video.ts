// O vídeo do imóvel é um link do YouTube: não ocupa o espaço do plano nem gasta os downloads dele.

/** O link no formato único que o banco aceita, ou null quando não é um vídeo do YouTube. */
export function youtubeLink(text: string) {
  const value = text.trim();
  const full = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(full)) return null;

  const url = new URL(full);
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = url.pathname.slice(1);
  if (host === "youtube.com") {
    id =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : /^\/(?:shorts|live|embed)\/([^/]+)/.exec(url.pathname)?.[1];
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://youtu.be/${id}` : null;
}
