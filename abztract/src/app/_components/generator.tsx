"use client";

import { useRef, useState } from "react";
import { copyArtworkSvg, downloadArtwork, type ExportFormat } from "../_lib/export";
import { toShapeSettings } from "../_lib/dial-config";
import { getFamily } from "../_lib/families";
import { SITE } from "../_lib/site";
import { createShareUrl } from "../_lib/url-state";
import { Artwork } from "./artwork";
import { GeneratorControls } from "./generator-controls";
import { ThemeToggle } from "./theme-toggle";
import { useGenerator } from "./use-generator";

export function Generator() {
  const svgRef = useRef<SVGSVGElement>(null);
  const exporting = useRef(false);
  const [error, setError] = useState("");
  const { values, setValues, theme, toggleTheme } = useGenerator();
  if (!values) return null;

  const settings = toShapeSettings(values);
  const options = {
    seed: values.seed,
    settings,
    transparent: values.export.transparent,
    size: Number(values.export.pngSize),
  };

  async function copy(type: "link" | "svg") {
    if (!values || !svgRef.current) return;
    setError("");
    try {
      if (type === "link") {
        await navigator.clipboard.writeText(createShareUrl(window.location.href, values).href);
      } else {
        await copyArtworkSvg({ ...options, svg: svgRef.current });
      }
    } catch {
      setError(
        type === "link"
          ? "Não deu pra copiar o link. Copie pela barra de endereço."
          : "Não deu pra copiar o SVG. Tente baixar o arquivo.",
      );
    }
  }

  async function download(format: ExportFormat) {
    if (!svgRef.current || exporting.current) return;
    exporting.current = true;
    setError("");
    try {
      await downloadArtwork(format, { ...options, svg: svgRef.current });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "O download falhou. Tente de novo.");
    } finally {
      exporting.current = false;
    }
  }

  return (
    <main style={{ backgroundColor: settings.background }} aria-label="Gerador de formas Abztract">
      <div className="grid min-h-svh place-items-center p-6">
        <Artwork
          settings={settings}
          svgRef={svgRef}
          label={`Símbolo: ${getFamily(settings.family).name}`}
          className="block aspect-square h-auto w-[min(52vmin,560px,100%)] max-[760px]:w-[min(65vw,360px,76svh)]"
        />
      </div>
      <ThemeToggle theme={theme} color={settings.color} onToggle={toggleTheme} />
      <footer
        className="fixed bottom-5 left-5 max-w-[calc(100vw-40px)] text-xs leading-relaxed"
        style={{ color: settings.color }}
      >
        <p className="m-0">
          <span className="opacity-60">{SITE.author} · </span>
          <a
            href={SITE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline underline-offset-4 opacity-60 hover:opacity-100"
          >
            Fale comigo no WhatsApp
          </a>
        </p>
      </footer>
      <GeneratorControls values={values} theme={theme} onChange={setValues} onCopy={copy} onDownload={download} />
      {error && (
        <p
          className="pointer-events-none fixed bottom-20 left-5 z-[10000] m-0 max-w-[min(360px,calc(100vw-40px))] rounded-md bg-aviso px-3 py-2 text-xs leading-normal text-foreground"
          role="alert"
        >
          {error}
        </p>
      )}
    </main>
  );
}
