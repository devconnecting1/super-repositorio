"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "cn";

import { Card } from "@/components/ui/card";

import panelDark from "./panel-dark.webp";
import panelLight from "./panel-light.webp";
import { PanelPicture } from "./panel-picture";

// Wide screens show a picture of the panel and load the live one only when the pointer passes over it, so this page
// doesn't load a second page inside it before anyone looks. The live panel is laid out at a fixed desktop size and
// scaled down to fit. Phones (below Tailwind's `sm`) get a still copy of its top instead.
// The pictures are 1440×810 captures of /dashboard/crm, light and dark: take them again when the panel changes.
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
  const [live, setLive] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const phone = window.matchMedia(PHONE_QUERY);
    const observer = new ResizeObserver(([entry]) => {
      setScale(phone.matches ? undefined : entry.contentRect.width / PANEL_WIDTH);
      if (phone.matches) setLoaded(false);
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
      <Card className="rounded-lg py-0" data-landing-dashboard-preview onPointerEnter={() => setLive(true)}>
        {/* Visual only: inert and without pointer events, so clicks, keys and scrolling stay on this page. */}
        <div
          ref={boxRef}
          className="pointer-events-none relative h-144 w-full overflow-hidden select-none sm:aspect-video sm:h-auto"
          inert
        >
          <div className="hidden sm:block">
            <PanelPicture className="block dark:hidden" eager image={panelLight} />
            <PanelPicture className="hidden dark:block" image={panelDark} />
          </div>
          {live && scale !== undefined && (
            <iframe
              className={cn(
                "absolute top-0 left-0 max-w-none origin-top-left border-0 transition-opacity duration-500",
                !loaded && "opacity-0",
              )}
              height={PANEL_HEIGHT}
              onLoad={(event) => {
                copyTheme(event.currentTarget);
                setLoaded(true);
              }}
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
