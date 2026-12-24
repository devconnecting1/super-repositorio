import { Alert, AlertDescription, AlertTitle } from "@blocos/blocks-ui/components/alert";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

const admonitionVariants = cva("flex flex-col gap-3", {
  variants: {
    variant: {
      default: "bg-card",
      success: "border-emerald-600/30 bg-emerald-500/10",
      warning: "border-amber-600/30 bg-amber-500/10",
      destructive: "border-destructive/30 bg-destructive/10",
    },
    layout: {
      vertical: "",
      horizontal: "@xl:flex-row @xl:items-center @xl:justify-between",
    },
  },
  defaultVariants: { variant: "default", layout: "vertical" },
});

const icons = {
  default: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  destructive: CircleAlertIcon,
};

export type AdmonitionProps = VariantProps<typeof admonitionVariants> & {
  title?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function Admonition({ variant = "default", layout, title, children, actions, className }: AdmonitionProps) {
  const Icon = icons[variant ?? "default"];

  return (
    <div className="@container w-full">
      <Alert role="note" className={cn(admonitionVariants({ variant, layout }), className)}>
        <div className="flex gap-3">
          <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="flex flex-col gap-0.5">
            {title && <AlertTitle className="col-start-auto">{title}</AlertTitle>}
            <AlertDescription className="col-start-auto text-foreground/80">{children}</AlertDescription>
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2 pl-7 @xl:pl-0">{actions}</div>}
      </Alert>
    </div>
  );
}
