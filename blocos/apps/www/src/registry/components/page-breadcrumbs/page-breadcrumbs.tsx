import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@blocos/blocks-ui/components/breadcrumb";
import { cn } from "cn";
import { Fragment, type ReactNode } from "react";

export type PageCrumb = { label: string; href?: string };

export function PageBreadcrumbs({
  items,
  actions,
  className,
}: {
  items: PageCrumb[];
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex min-h-12 w-full items-center justify-between gap-3 border-b bg-card px-4 py-2", className)}
    >
      <Breadcrumb aria-label="Trilha de navegação" className="min-w-0">
        <BreadcrumbList>
          {items.map((item, index) => (
            <Fragment key={item.label}>
              {index > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem>
                {item.href && index < items.length - 1 ? (
                  <BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
