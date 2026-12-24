import { Input } from "@blocos/blocks-ui/components/input";
import { Label } from "@blocos/blocks-ui/components/label";

export default function Example() {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="empresa">Nome da empresa</Label>
      <Input id="empresa" placeholder="Estúdio Ipê" />
    </div>
  );
}
