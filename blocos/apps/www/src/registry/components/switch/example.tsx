import { Label } from "@blocos/blocks-ui/components/label";
import { Switch } from "@blocos/blocks-ui/components/switch";

export default function Example() {
  return (
    <div className="flex flex-col gap-4">
      <Label className="flex items-center justify-between gap-4">
        Avisar novos pedidos <Switch defaultChecked />
      </Label>
      <Label className="flex items-center justify-between gap-4">
        Resumo semanal <Switch />
      </Label>
    </div>
  );
}
