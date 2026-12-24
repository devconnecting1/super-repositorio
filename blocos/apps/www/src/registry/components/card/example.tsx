import { Button } from "@blocos/blocks-ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@blocos/blocks-ui/components/card";

export default function Example() {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>Visita ao apartamento</CardTitle>
        <CardDescription>Sexta, 12 de março, às 10h</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">Rafael Nogueira quer ver o imóvel da Rua das Acácias.</CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Remarcar</Button>
        <Button>Confirmar</Button>
      </CardFooter>
    </Card>
  );
}
