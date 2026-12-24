import { Label } from "@blocos/blocks-ui/components/label";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@blocos/blocks-ui/components/native-select";
import { useId } from "react";

export default function Example() {
  const id = useId();

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Cidade do imóvel</Label>
      <NativeSelect id={id} className="w-full" defaultValue="">
        <NativeSelectOption value="">Escolha a cidade</NativeSelectOption>
        <NativeSelectOptGroup label="Baixada Fluminense">
          <NativeSelectOption value="nova-iguacu">Nova Iguaçu</NativeSelectOption>
          <NativeSelectOption value="mesquita">Mesquita</NativeSelectOption>
          <NativeSelectOption value="nilopolis">Nilópolis</NativeSelectOption>
        </NativeSelectOptGroup>
        <NativeSelectOptGroup label="Capital">
          <NativeSelectOption value="rio">Rio de Janeiro</NativeSelectOption>
        </NativeSelectOptGroup>
      </NativeSelect>
    </div>
  );
}
