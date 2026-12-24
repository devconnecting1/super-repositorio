/** Os comandos que o site mostra. São montados só aqui e exibidos só pelo CommandCard. */
export const packageManagers = ["pnpm", "npm", "yarn", "bun"] as const;
export type PackageManager = (typeof packageManagers)[number];

/** `shadcn` é o que vem depois do nome da ferramenta, como "add button". `packages` são dependências do npm. */
export type Command = { shadcn: string } | { packages: string[] };

const shadcn: Record<PackageManager, string> = {
  pnpm: "pnpm dlx shadcn@latest",
  npm: "npx shadcn@latest",
  yarn: "yarn dlx shadcn@latest",
  bun: "bunx --bun shadcn@latest",
};

const install: Record<PackageManager, string> = {
  pnpm: "pnpm add",
  npm: "npm install",
  yarn: "yarn add",
  bun: "bun add",
};

export function commandText(command: Command, manager: PackageManager) {
  return "shadcn" in command
    ? `${shadcn[manager]} ${command.shadcn}`
    : `${install[manager]} ${command.packages.join(" ")}`;
}
