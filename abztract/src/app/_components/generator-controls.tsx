import { DialRoot, useDialKitController } from "dialkit";
import { useEffect, useMemo, useRef, useState } from "react";
import { fromPanel, panelConfig, toPanel, type GeneratorValues } from "../_lib/dial-config";
import { randomize, selectShape } from "../_lib/generator-state";
import { THEME_COLORS, type Theme } from "../_lib/theme";
import { readGeneratorQuery } from "../_lib/url-state";

interface ControlsProps {
  values: GeneratorValues;
  theme: Theme;
  onChange: (values: GeneratorValues) => void;
  onCopy: (type: "link" | "svg") => void;
  onDownload: (format: "svg" | "png") => void;
}

// Only the picker needs a conversion. Keep the original CSS color in the artwork and share URL.
function pickerColor(value: string) {
  if (!/^(?:lab|lch|oklab|color)\(/i.test(value) || /^color\(display-p3 /i.test(value)) return value;

  const probe = document.createElement("span");
  probe.hidden = true;
  probe.style.color = `oklch(from ${value} l c h / alpha)`;
  if (!probe.style.color) probe.style.color = `color-mix(in oklch, ${value}, ${value})`;
  if (!probe.style.color) return value;

  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  // Achromatic colors can have a missing hue. DialKit requires numeric channels.
  return color.startsWith("oklch(") ? color.replace(/\bnone\b/g, "0") : value;
}

// Keep hidden fields and original URL values when DialKit adjusts a displayed control.
function applyEdits<T extends Record<string, string | number | boolean>>(
  current: T,
  previous: Record<string, unknown>,
  next: Record<string, unknown>,
): T {
  const result = { ...current };
  for (const key in current) {
    const value = next[key];
    if (value !== previous[key] && typeof value === typeof current[key]) {
      result[key] = value as T[typeof key];
    }
  }
  return result;
}

export function GeneratorControls({ values, theme, onChange, onCopy, onDownload }: ControlsProps) {
  const [ready, setReady] = useState(false);
  // No celular o painel começa recolhido, para não cobrir o desenho.
  const [startOpen] = useState(() => window.matchMedia("(min-width: 761px)").matches);
  const { family, style } = values.shape;
  const { overlay, layers } = values.composition;
  const layered = layers > 1;
  const { config, labels } = useMemo(
    () => panelConfig(family, style, overlay, layered),
    [family, style, overlay, layered],
  );
  const {
    values: controls,
    getValues,
    setValues,
  } = useDialKitController("Abztract", config, {
    onAction(path) {
      switch (path) {
        case "sortear":
          return onChange(randomize(values));
        case "restaurar":
          return onChange(readGeneratorQuery(new URLSearchParams(), THEME_COLORS[theme]));
        case "exportar.copiarLink":
          return onCopy("link");
        case "exportar.copiarSvg":
          return onCopy("svg");
        case "exportar.baixarSvg":
          return onDownload("svg");
        case "exportar.baixarPng":
          return onDownload("png");
      }
    },
  });
  const synced = useRef<{
    source: GeneratorValues;
    config: typeof config;
    controls: typeof controls;
  } | null>(null);

  useEffect(() => {
    const last = synced.current;
    // Navigation, generator actions and changes to visible controls need a fresh snapshot.
    if (last?.source === values && last.config === config) return;
    const finish = {
      ...values.finish,
      color: pickerColor(values.finish.color),
      background: pickerColor(values.finish.background),
    };
    setValues(toPanel({ ...values, finish }, labels) as Parameters<typeof setValues>[0]);
    synced.current = { source: values, config, controls: getValues() };
    if (!last) setReady(true);
  }, [config, getValues, labels, setValues, values]);

  useEffect(() => {
    const last = synced.current;
    if (!last || controls === last.controls || controls !== getValues()) return;
    const { source } = last;
    const next = fromPanel(controls, labels);
    const previous = fromPanel(last.controls, labels);
    const seed = typeof next.seed === "string" ? next.seed : source.seed;
    const familyChanged = next.shape.family !== previous.shape.family;
    if (next.seed !== previous.seed || familyChanged) {
      onChange(selectShape(source, seed, familyChanged ? String(next.shape.family) : undefined));
      return;
    }

    const edited = {
      seed: source.seed,
      keepFamily: typeof next.keepFamily === "boolean" ? next.keepFamily : source.keepFamily,
      shape: applyEdits(source.shape, previous.shape, next.shape),
      finish: applyEdits(source.finish, previous.finish, next.finish),
      composition: applyEdits(source.composition, previous.composition, next.composition),
      export: applyEdits(source.export, previous.export, next.export),
    };
    // Direct edits already live in DialKit. Avoid sending each slider movement back to it.
    synced.current = { source: edited, config, controls };
    onChange(edited);
  }, [config, controls, getValues, labels, onChange]);

  return ready ? <DialRoot theme={theme} defaultOpen={startOpen} productionEnabled /> : null;
}
