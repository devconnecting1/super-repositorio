import { Checkbox } from "@blocos/blocks-ui/components/checkbox";
import { Label } from "@blocos/blocks-ui/components/label";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <Label className="flex items-center gap-2">
        <Checkbox defaultChecked /> Enviar lembrete por e-mail
      </Label>
      <Label className="flex items-center gap-2">
        <Checkbox /> Enviar lembrete por WhatsApp
      </Label>
      <Label className="flex items-center gap-2">
        <Checkbox disabled /> Enviar por SMS (indisponível)
      </Label>
    </div>
  );
}
