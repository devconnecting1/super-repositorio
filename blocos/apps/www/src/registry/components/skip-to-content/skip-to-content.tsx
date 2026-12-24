import { buttonVariants } from "@blocos/blocks-ui/components/button";
import { cn } from "cn";

export function SkipToContent({
  href = "#conteudo",
  children = "Pular para o conteúdo",
  className,
}: {
  href?: string;
  children?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        buttonVariants(),
        "sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2",
        className,
      )}
    >
      {children}
    </a>
  );
}
