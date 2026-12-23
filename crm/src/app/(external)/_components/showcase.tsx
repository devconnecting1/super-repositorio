"use client";

import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";

// The panel is laid out at a fixed desktop size and scaled down to fit, so phones show the same view.
const PANEL_WIDTH = 1440;
const PANEL_HEIGHT = 810;

export function Showcase() {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PANEL_WIDTH));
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
          className="pointer-events-none relative aspect-video w-full overflow-hidden select-none"
          inert
        >
          {scale > 0 && (
            <iframe
              className="absolute top-0 left-0 max-w-none origin-top-left border-0"
              height={PANEL_HEIGHT}
              loading="lazy"
              onLoad={() => setLoaded(true)}
              ref={frameRef}
              src="/dashboard/crm"
              style={{ transform: `scale(${scale})` }}
              tabIndex={-1}
              title="Painel de CRM do SIGRA"
              width={PANEL_WIDTH}
            />
          )}
        </div>
      </Card>
    </section>
  );
}
