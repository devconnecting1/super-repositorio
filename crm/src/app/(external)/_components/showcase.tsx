"use client";

import { useEffect, useRef, useState } from "react";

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
  const [loaded, setLoaded] = useState(false);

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
  useEffect(() => {
    if (!loaded) return;
    const page = document.documentElement;
    const copyTheme = () => {
      const panel = frameRef.current?.contentDocument?.documentElement;
      if (!panel) return;
      const dark = page.classList.contains("dark");
      panel.classList.toggle("dark", dark);
      panel.style.colorScheme = dark ? "dark" : "light";
      panel.style.overflow = "hidden";
    };
    copyTheme();
    const observer = new MutationObserver(copyTheme);
    observer.observe(page, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [loaded]);

  return (
    <section aria-label="Prévia do SIGRA">
      <Card className="rounded-lg py-0" data-landing-dashboard-preview>
        {/* Visual only: inert and without pointer events, so clicks, keys and scrolling stay on this page. */}
        <div
          ref={boxRef}
          className="pointer-events-none relative h-144 w-full overflow-hidden select-none sm:aspect-video sm:h-auto"
          inert
        >
          {frame && (
            <iframe
              className="absolute top-0 left-0 max-w-none origin-top-left border-0"
              height={frame.height}
              loading="lazy"
              onLoad={() => setLoaded(true)}
              ref={frameRef}
              src="/dashboard/crm"
              style={{ transform: `scale(${frame.scale})` }}
              tabIndex={-1}
              title="Painel de CRM do SIGRA"
              width={frame.width}
            />
          )}
          {/* The phone panel is taller than the box, so it fades out instead of ending on a hard cut. */}
          <div className="from-background absolute inset-x-0 bottom-0 h-20 bg-linear-to-t to-transparent sm:hidden" />
        </div>
      </Card>
    </section>
  );
}
