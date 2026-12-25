/** A cor da barra do celular em volta do app: o fundo do tema claro e o do escuro. */
export const STATUS_BAR_COLORS = { light: "#ffffff", dark: "#0a0a0a" } as const;

/** O tema do SIGRA é escolhido dentro dele, e não só pelo celular: a barra acompanha a escolha. */
export function paintStatusBar(mode: keyof typeof STATUS_BAR_COLORS) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", STATUS_BAR_COLORS[mode]);
}
