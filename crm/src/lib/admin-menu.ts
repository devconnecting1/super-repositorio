// As telas do administrador dentro do painel e o que o menu dele mostra. Quem libera cada tela é o cookie
// assinado, conferido na própria tela; o cookie daqui só guarda o que aparece no menu.

/** O código e a apresentação. Também o começo do endereço de Erros, Feedback, Quem pagou e Lucro. */
export const ADMIN_PATH = "/dashboard/admin";

export function isAdminScreen(pathname: string) {
  return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
}

export const ADMIN_MENU_COOKIE = "sigra-menu-admin";

/** Os grupos de modelos do menu do administrador que dá para esconder. */
export interface AdminMenu {
  panels: boolean;
  pages: boolean;
}

/** Sem escolha guardada, a conta do desenvolvedor começa sem os modelos; as outras continuam com eles. */
export function readAdminMenu(value: string | undefined, developer: boolean): AdminMenu {
  const found = /^p([01])g([01])$/.exec(value ?? "");
  if (!found) return { panels: !developer, pages: !developer };
  return { panels: found[1] === "1", pages: found[2] === "1" };
}

export function writeAdminMenu({ panels, pages }: AdminMenu) {
  return `p${panels ? 1 : 0}g${pages ? 1 : 0}`;
}
