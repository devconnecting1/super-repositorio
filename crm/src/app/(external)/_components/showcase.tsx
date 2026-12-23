"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";

// Wide screens show the live panel, laid out at a fixed desktop size and scaled down to fit.
// Phones (below Tailwind's `sm`) get a still copy of its top instead, so they don't load a second page inside this one.
const PANEL_WIDTH = 1440;
const PANEL_HEIGHT = 810;
const PHONE_QUERY = "(width < 40rem)";

// The panel is a separate document, so the theme chosen on this page is copied into it, without its scrollbar.
function copyTheme(frame: HTMLIFrameElement | null) {
  const panel = frame?.contentDocument?.documentElement;
  if (!panel) return;
  const dark = document.documentElement.classList.contains("dark");
  panel.classList.toggle("dark", dark);
  panel.style.colorScheme = dark ? "dark" : "light";
  panel.style.overflow = "hidden";
}

export function Showcase({ phonePanel }: { readonly phonePanel: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState<number>();

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const phone = window.matchMedia(PHONE_QUERY);
    const observer = new ResizeObserver(([entry]) => {
      setScale(phone.matches ? undefined : entry.contentRect.width / PANEL_WIDTH);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const observer = new MutationObserver(() => copyTheme(frameRef.current));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <section aria-label="Prévia do SIGRA">
      <Card className="rounded-lg py-0" data-landing-dashboard-preview>
        {/* Visual only: inert and without pointer events, so clicks, keys and scrolling stay on this page. */}
        <div
          ref={boxRef}
          className="pointer-events-none relative h-144 w-full overflow-hidden select-none sm:aspect-video sm:h-auto"
          inert
        >
          {scale !== undefined && (
            <iframe
              className="absolute top-0 left-0 max-w-none origin-top-left border-0"
              height={PANEL_HEIGHT}
              loading="lazy"
              onLoad={(event) => copyTheme(event.currentTarget)}
              ref={frameRef}
              src="/dashboard/crm"
              style={{ transform: `scale(${scale})` }}
              tabIndex={-1}
              title="Painel de CRM do SIGRA"
              width={PANEL_WIDTH}
            />
          )}
          <div className="sm:hidden">{phonePanel}</div>
          {/* The phone copy is taller than the box, so it fades out instead of ending on a hard cut. */}
          <div className="from-background absolute inset-x-0 bottom-0 h-20 bg-linear-to-t to-transparent sm:hidden" />
        </div>
      </Card>
    </section>
  );
}
