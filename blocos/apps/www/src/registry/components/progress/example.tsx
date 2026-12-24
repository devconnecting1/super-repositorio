import { Progress, ProgressLabel, ProgressValue } from "@blocos/blocks-ui/components/progress";

export default function Example() {
  return (
    <Progress value={68}>
      <ProgressLabel>Importando clientes</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}
