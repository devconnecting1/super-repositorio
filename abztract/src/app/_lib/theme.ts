export type Theme = "dark" | "light";

// Cores do desenho em cada tema. Quem escolhe outras cores no painel fica com as suas.
export const THEME_COLORS: Record<Theme, { color: string; background: string }> = {
  dark: { color: "#ffffff", background: "#000000" },
  light: { color: "#000000", background: "#ffffff" },
};

export const THEME_STORAGE_KEY = "abztract-tema";

// Roda antes da página aparecer, para o tema claro não piscar em preto.
export const THEME_SCRIPT = `try{var b=(new URLSearchParams(location.search).get("background")||"").toLowerCase(),s=localStorage.getItem("${THEME_STORAGE_KEY}");document.documentElement.dataset.theme=b==="#ffffff"?"light":b==="#000000"?"dark":s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}catch(e){}`;

function normalize(value: string) {
  const color = value.trim().toLowerCase();
  return /^#[\da-f]{3}$/.test(color) ? `#${[...color.slice(1)].map((digit) => digit + digit).join("")}` : color;
}

// Diz de qual tema é o par de cores, ou null quando a pessoa escolheu as próprias.
export function themeOfColors(color: string, background: string): Theme | null {
  const match = (theme: Theme) =>
    normalize(color) === THEME_COLORS[theme].color && normalize(background) === THEME_COLORS[theme].background;
  if (match("dark")) return "dark";
  return match("light") ? "light" : null;
}

export function preferredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Sem armazenamento (navegação privada, por exemplo): segue o sistema.
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function storeTheme(theme: Theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // O tema vale só nesta visita.
  }
}
