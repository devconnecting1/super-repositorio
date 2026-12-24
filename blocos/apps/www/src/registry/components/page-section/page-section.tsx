import { cn } from "cn";
import { useId, type ReactNode } from "react";

export type PageSectionProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  orientation?: "vertical" | "horizontal";
  children: ReactNode;
  className?: string;
};

export function PageSection({
  title,
  description,
  actions,
  orientation = "vertical",
  children,
  className,
}: PageSectionProps) {
  const id = useId();
  const horizontal = orientation === "horizontal";

  return (
    <div className="@container w-full">
      <section
        aria-labelledby={id}
        className={cn("flex flex-col gap-4 py-6", horizontal && "@2xl:flex-row @2xl:gap-10", className)}
      >
        <div
          className={cn(
            "flex items-start justify-between gap-4",
            horizontal && "@2xl:w-64 @2xl:shrink-0 @2xl:flex-col @2xl:justify-start",
          )}
        >
          <div>
            <h2 id={id} className="text-base font-medium">
              {title}
            </h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </section>
    </div>
  );
}
