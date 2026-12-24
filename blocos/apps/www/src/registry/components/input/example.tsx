import { Input } from "@blocos/blocks-ui/components/input";

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <Input aria-label="Nome" placeholder="Nome completo" />
      <Input aria-label="E-mail" type="email" defaultValue="marina@ipe.example" />
      <Input aria-label="CEP" aria-invalid defaultValue="123" />
      <Input aria-label="Plano" disabled defaultValue="Profissional" />
    </div>
  );
}
