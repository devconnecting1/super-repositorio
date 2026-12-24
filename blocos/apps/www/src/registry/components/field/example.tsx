import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@blocos/blocks-ui/components/field";
import { Input } from "@blocos/blocks-ui/components/input";

export default function Example() {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="nome">Nome</FieldLabel>
        <Input id="nome" defaultValue="Rafael Nogueira" />
        <FieldDescription>Como aparece nas cobranças.</FieldDescription>
      </Field>
      <Field data-invalid>
        <FieldLabel htmlFor="telefone">Telefone</FieldLabel>
        <Input id="telefone" aria-invalid defaultValue="21 9" />
        <FieldError>Informe o telefone com DDD.</FieldError>
      </Field>
    </FieldGroup>
  );
}
