import { Label } from "@blocos/blocks-ui/components/label";
import { RadioGroup, RadioGroupItem } from "@blocos/blocks-ui/components/radio-group";

export default function Example() {
  return (
    <RadioGroup defaultValue="pix" aria-label="Forma de pagamento">
      {[
        ["pix", "Pix"],
        ["boleto", "Boleto"],
        ["cartao", "Cartão de crédito"],
      ].map(([value, label]) => (
        <Label key={value} className="flex items-center gap-2">
          <RadioGroupItem value={value} /> {label}
        </Label>
      ))}
    </RadioGroup>
  );
}
