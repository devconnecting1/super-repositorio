import { Button } from "@blocos/blocks-ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@blocos/blocks-ui/components/empty";
import { UsersIcon } from "lucide-react";

export default function Example() {
  return (
    <Empty className="border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum cliente ainda</EmptyTitle>
        <EmptyDescription>Cadastre o primeiro para começar a marcar atendimentos.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>Cadastrar cliente</Button>
      </EmptyContent>
    </Empty>
  );
}
