"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "cn";

import { Card } from "@/components/ui/card";

// Wide screens lay the panel out at a fixed desktop size and scale it down to fit.
// Phones (below Tailwind's `sm`) lay it out at the width of the box, so its own mobile layout shows at full size.
// Its top bar needs 360px, so a narrower box gets a 360px panel scaled down a little instead of a cut one.
const PANEL_WIDTH = 1440;
const PANEL_HEIGHT = 810;
const PHONE_MIN_WIDTH = 360;
const PHONE_QUERY = "(width < 40rem)";

type Frame = { width: number; height: number; scale: number };

export function Showcase() {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [frame, setFrame] = useState<Frame>();

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const phone = window.matchMedia(PHONE_QUERY);
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const panelWidth = phone.matches ? Math.max(Math.round(width), PHONE_MIN_WIDTH) : PANEL_WIDTH;
      const scale = width / panelWidth;
      setFrame({ width: panelWidth, height: phone.matches ? Math.round(height / scale) : PANEL_HEIGHT, scale });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // The panel is a separate document, so the theme chosen on this page is copied into it, without its scrollbar.
  // It is in the server HTML and can finish loading before this code runs, so copy now and again on every load.
  useEffect(() => {
    const panelFrame = frameRef.current;
    if (!panelFrame) return;
    const page = document.documentElement;
    const copyTheme = () => {
      const panel = panelFrame.contentDocument?.documentElement;
      if (!panel) return;
      const dark = page.classList.contains("dark");
      panel.classList.toggle("dark", dark);
      panel.style.colorScheme = dark ? "dark" : "light";
      panel.style.overflow = "hidden";
    };
    copyTheme();
    panelFrame.addEventListener("load", copyTheme);
    const observer = new MutationObserver(copyTheme);
    observer.observe(page, { attributes: true, attributeFilter: ["class"] });
    return () => {
      panelFrame.removeEventListener("load", copyTheme);
      observer.disconnect();
    };
  }, []);

  return (
    <section aria-label="Prévia do SIGRA">
      <Card className="rounded-lg py-0" data-landing-dashboard-preview>
        {/* Visual only: inert and without pointer events, so clicks, keys and scrolling stay on this page. */}
        <div
          ref={boxRef}
          className="@container pointer-events-none relative h-144 w-full overflow-hidden select-none sm:aspect-video sm:h-auto"
          inert
        >
          {/* In the server HTML so it loads together with the page. CSS sizes it until the box is measured. */}
          <iframe
            className={cn(
              "absolute top-0 left-0 max-w-none origin-top-left border-0",
              !frame && "h-full w-full min-w-[360px] sm:h-[810px] sm:w-[1440px] sm:[scale:tan(atan2(100cqw,1440px))]",
            )}
            height={frame ? frame.height : undefined}
            ref={frameRef}
            src="/dashboard/crm"
            style={frame && { transform: `scale(${frame.scale})` }}
            tabIndex={-1}
            title="Painel de CRM do SIGRA"
            width={frame ? frame.width : undefined}
          />
          {/* The phone panel is taller than the box, so it fades out instead of ending on a hard cut. */}
          <div className="from-background absolute inset-x-0 bottom-0 h-20 bg-linear-to-t to-transparent sm:hidden" />
        </div>
      </Card>
    </section>
  );
}
