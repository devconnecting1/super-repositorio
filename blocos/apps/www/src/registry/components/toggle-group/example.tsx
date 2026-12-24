import { ToggleGroup, ToggleGroupItem } from "@blocos/blocks-ui/components/toggle-group";

export default function Example() {
  return (
    <div className="flex justify-center">
      <ToggleGroup variant="outline" defaultValue={["lista"]} aria-label="Visão">
        <ToggleGroupItem value="lista">Lista</ToggleGroupItem>
        <ToggleGroupItem value="quadro">Quadro</ToggleGroupItem>
        <ToggleGroupItem value="agenda">Agenda</ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
