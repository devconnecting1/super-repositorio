import { Avatar, AvatarFallback } from "@blocos/blocks-ui/components/avatar";

export default function Example() {
  return (
    <ul className="flex flex-col gap-3">
      {[
        ["MD", "Marina Duarte", "Corretora"],
        ["RN", "Rafael Nogueira", "Atendimento"],
      ].map(([iniciais, nome, papel]) => (
        <li key={nome} className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>{iniciais}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">{nome}</p>
            <p className="text-xs text-muted-foreground">{papel}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
