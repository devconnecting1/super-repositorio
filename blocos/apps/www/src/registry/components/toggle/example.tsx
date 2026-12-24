import { Toggle } from "@blocos/blocks-ui/components/toggle";
import { BoldIcon, ItalicIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex justify-center gap-2">
      <Toggle variant="outline" aria-label="Negrito" defaultPressed>
        <BoldIcon /> Negrito
      </Toggle>
      <Toggle variant="outline" aria-label="Itálico">
        <ItalicIcon /> Itálico
      </Toggle>
    </div>
  );
}
