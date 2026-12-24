import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const pageContainerVariants = cva("mx-auto w-full px-4 sm:px-6 lg:px-8", {
  variants: {
    size: {
      small: "max-w-3xl",
      default: "max-w-[75rem]",
      large: "max-w-[100rem]",
      full: "max-w-none",
    },
  },
  defaultVariants: { size: "default" },
});

export type PageContainerProps = ComponentProps<"div"> & VariantProps<typeof pageContainerVariants>;

export function PageContainer({ size, className, ...props }: PageContainerProps) {
  return <div className={cn(pageContainerVariants({ size }), className)} {...props} />;
}
