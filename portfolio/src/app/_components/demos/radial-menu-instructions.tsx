function Shortcut({ keys, action }: { keys: string[]; action: string }) {
  return (
    <li className="flex items-center gap-1.5">
      {keys.map((key) => (
        <kbd
          key={key}
          className="grid h-5 min-w-5 place-items-center rounded border border-neutral-200 bg-white px-1 font-sans text-xs text-neutral-600"
        >
          {key}
        </kbd>
      ))}
      {action}
    </li>
  );
}

export function RadialMenuInstructions() {
  return (
    <div className="flex flex-col gap-3 text-sm text-neutral-500">
      <ul aria-label="Atalhos do teclado" className="flex flex-wrap gap-x-5 gap-y-2 pointer-coarse:hidden">
        <Shortcut keys={["↑", "↓"]} action="Navegar" />
        <Shortcut keys={["Enter"]} action="Escolher" />
        <Shortcut keys={["Esc"]} action="Fechar" />
      </ul>
      <p className="hidden pointer-coarse:block">Toque em uma ação para escolher. Toque fora para fechar.</p>
      <p>Seus arquivos e a área de transferência não são alterados.</p>
    </div>
  );
}
