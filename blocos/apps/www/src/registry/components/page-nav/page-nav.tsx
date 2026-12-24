import { cn } from "cn";

export type PageNavItem = { label: string; href: string; active?: boolean };

export function PageNav({
  items,
  label = "Seções da página",
  className,
}: {
  items: PageNavItem[];
  label?: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("w-full overflow-x-auto border-b bg-card px-4", className)}>
      <ul className="flex gap-5">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className="relative flex py-3 text-sm whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-foreground"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
