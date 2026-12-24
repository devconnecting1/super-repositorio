import { AspectRatio } from "@blocos/blocks-ui/components/aspect-ratio";

export default function Example() {
  return (
    <AspectRatio
      ratio={16 / 9}
      className="flex items-center justify-center rounded-lg border bg-card text-sm text-muted-foreground"
    >
      Foto em 16 por 9
    </AspectRatio>
  );
}
