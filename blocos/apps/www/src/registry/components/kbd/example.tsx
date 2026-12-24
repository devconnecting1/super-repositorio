import { Kbd, KbdGroup } from "@blocos/blocks-ui/components/kbd";

export default function Example() {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      <li className="flex items-center justify-between gap-4">
        Buscar
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </li>
      <li className="flex items-center justify-between gap-4">
        Salvar
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>S</Kbd>
        </KbdGroup>
      </li>
      <li className="flex items-center justify-between gap-4">
        Fechar <Kbd>Esc</Kbd>
      </li>
    </ul>
  );
}
