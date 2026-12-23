import { cn } from "cn";

import { site } from "@/lib/site";

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("text-xs text-muted-foreground lg:mt-auto", className)}>
      feito por{" "}
      <a
        href={site.author.url}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        {site.author.name}
      </a>
    </footer>
  );
}
