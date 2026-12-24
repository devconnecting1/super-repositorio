import { Alert, AlertDescription, AlertTitle } from "@blocos/blocks-ui/components/alert";
import { InfoIcon } from "lucide-react";

export default function Example() {
  return (
    <Alert>
      <InfoIcon />
      <AlertTitle>Backup feito</AlertTitle>
      <AlertDescription>Os dados de ontem à noite estão guardados.</AlertDescription>
    </Alert>
  );
}
