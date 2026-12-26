import type { DialConfig, ResolvedValues } from "dialkit";
import { DEFAULT_SETTINGS, FAMILIES, getFamily, OVERLAY_DETAIL_MAX, overlayFrequencyRange } from "./families";
import { MIN_RIBBON_STROKE } from "./geometry";
import { INITIAL_SEED } from "./seed";
import type { ShapeSettings, ShapeStyle } from "./types";

export const STYLE_OPTIONS: { value: ShapeStyle; label: string }[] = [
  { value: "outline", label: "Contorno" },
  { value: "solid", label: "Cheio" },
  { value: "double", label: "Linha dupla" },
  { value: "woven", label: "Fita" },
  { value: "dashed", label: "Tracejado" },
];

const familyOptions = FAMILIES.map(({ id, name }) => ({ value: id, label: name }));

export const DIAL_CONFIG = {
  seed: { type: "text", default: INITIAL_SEED, placeholder: "Uma palavra, um nome, o que quiser…" },
  keepFamily: true as boolean,
  shape: {
    family: {
      type: "select",
      options: familyOptions,
      default: DEFAULT_SETTINGS.family,
    },
    style: { type: "select", options: STYLE_OPTIONS, default: DEFAULT_SETTINGS.style },
    frequency: [DEFAULT_SETTINGS.frequency, 1, 16, 1],
    detail: [DEFAULT_SETTINGS.detail, 1, 12, 1],
    phase: [DEFAULT_SETTINGS.phase, 0, 360, 1],
    warp: [DEFAULT_SETTINGS.warp, 0, 0.8, 0.01],
    centerSize: [DEFAULT_SETTINGS.centerSize, 0.25, 0.9, 0.01],
    frameThickness: [DEFAULT_SETTINGS.frameThickness, 0.4, 1.5, 0.01],
  },
  finish: {
    stroke: [DEFAULT_SETTINGS.stroke, 0.5, 14, 0.1],
    color: { type: "color", default: DEFAULT_SETTINGS.color, allowGradient: false },
    background: { type: "color", default: DEFAULT_SETTINGS.background, allowGradient: false },
    lineEnds: { type: "select", options: ["round", "butt", "square"], default: DEFAULT_SETTINGS.cap },
  },
  composition: {
    layers: [DEFAULT_SETTINGS.layers, 1, 4, 1],
    spacing: [DEFAULT_SETTINGS.spacing, 0.05, 0.28, 0.01],
    copies: [DEFAULT_SETTINGS.copies, 1, 6, 1],
    rotation: [DEFAULT_SETTINGS.rotation, 0, 360, 1],
    aspect: [DEFAULT_SETTINGS.aspect, 0.4, 1.6, 0.01],
    overlay: {
      type: "select",
      options: [{ value: "none", label: "Nenhuma" }, ...familyOptions],
      default: "none",
    },
    overlayScale: [DEFAULT_SETTINGS.overlayScale, 0.1, 1, 0.01],
    overlayRotation: [DEFAULT_SETTINGS.overlayRotation, 0, 360, 1],
  },
  export: {
    transparent: true as boolean,
    pngSize: { type: "select", options: ["1024", "2048", "4096"], default: "2048" },
  },
} satisfies DialConfig;

export type GeneratorValues = ResolvedValues<typeof DIAL_CONFIG>;

// Only limit the displayed controls. Keep the original URL values when an overlay is toggled.
function shapeControl(familyId: string, overlay: string, key: "frequency" | "detail") {
  const family = getFamily(familyId);
  const index = key === "frequency" ? 0 : 1;
  const field = key === "frequency" ? "frequencyRange" : "detailRange";
  const [, min, max] = DIAL_CONFIG.shape[key];
  const range = family[field] ?? [min, max];
  if (overlay !== "none") {
    const other = getFamily(overlay);
    const otherRange = other[field] ?? [min, max];
    if (otherRange) {
      const [low, high] = key === "frequency" ? overlayFrequencyRange(other.id) : [1, OVERLAY_DETAIL_MAX];
      const start = Math.max(otherRange[0], low);
      const end = Math.min(otherRange[1], high);
      if (start < end) {
        if (!range) return { label: other.labels[index], min: start, max: end };
        return {
          label: key === "frequency" ? "Frequência" : "Detalhe",
          min: Math.min(range[0], start),
          max: Math.max(range[1], end),
        };
      }
    }
  }
  return range ? { label: family.labels[index], min: range[0], max: range[1] } : null;
}

function visibleControls(visible: boolean, controls: DialConfig): DialConfig {
  return visible ? controls : {};
}

// O DialKit usa o nome de cada chave como rótulo do controle, por isso o painel tem chaves em português.
// O resto do app e os endereços compartilhados continuam com os nomes internos; toPanel e fromPanel traduzem.
const YES_NO = [
  { value: "off", label: "Não" },
  { value: "on", label: "Sim" },
];

const CAP_OPTIONS = [
  { value: "round", label: "Redondas" },
  { value: "butt", label: "Retas" },
  { value: "square", label: "Quadradas" },
];

export type ShapeLabels = Partial<Record<"frequency" | "detail", string>>;

export function panelConfig(family: string, style: string, overlay: string, layered: boolean) {
  const { shape, finish, composition } = DIAL_CONFIG;
  const badge = family === "badge" || overlay === "badge";
  const ribbon = style === "woven" && overlay === "none";
  const [stroke, min, max, step] = finish.stroke;
  const strokeMin = ribbon ? MIN_RIBBON_STROKE : min;

  // Frequency e detail mudam de nome conforme a família. Nos endereços continuam frequency e detail.
  const geometry: DialConfig = {};
  const labels: ShapeLabels = {};
  for (const key of ["frequency", "detail"] as const) {
    const control = shapeControl(family, overlay, key);
    if (!control) continue;
    labels[key] = control.label;
    const initial = Math.max(control.min, Math.min(control.max, shape[key][0]));
    geometry[control.label] = [initial, control.min, control.max, 1];
  }

  const config = {
    sortear: { type: "action" },
    restaurar: { type: "action" },
    semente: DIAL_CONFIG.seed,
    "manter família": { type: "select", options: YES_NO, default: "on" },
    forma: {
      família: shape.family,
      estilo: shape.style,
      ...geometry,
      fase: shape.phase,
      distorção: shape.warp,
      ...visibleControls(badge, {
        "tamanho do centro": shape.centerSize,
        "espessura da moldura": shape.frameThickness,
      }),
    },
    acabamento: {
      traço: [Math.max(stroke, strokeMin), strokeMin, max, step],
      cor: finish.color,
      fundo: finish.background,
      extremidades: { type: "select", options: CAP_OPTIONS, default: finish.lineEnds.default },
    },
    composição: {
      _collapsed: true,
      camadas: composition.layers,
      ...visibleControls(layered, { espaçamento: composition.spacing }),
      cópias: composition.copies,
      rotação: composition.rotation,
      proporção: composition.aspect,
      sobreposição: composition.overlay,
      ...visibleControls(overlay !== "none", {
        "escala sobreposta": composition.overlayScale,
        "giro sobreposto": composition.overlayRotation,
      }),
    },
    exportar: {
      "fundo transparente": { type: "select", options: YES_NO, default: "on" },
      resolução: DIAL_CONFIG.export.pngSize,
      copiarLink: { type: "action", label: "Copiar link" },
      copiarSvg: { type: "action", label: "Copiar SVG" },
      baixarSvg: { type: "action", label: "Baixar SVG" },
      baixarPng: { type: "action", label: "Baixar PNG" },
    },
  } satisfies DialConfig;

  return { config, labels };
}

const onOff = (value: boolean) => (value ? "on" : "off");

export function toPanel(values: GeneratorValues, labels: ShapeLabels) {
  const { shape, finish, composition } = values;
  return {
    semente: values.seed,
    "manter família": onOff(values.keepFamily),
    forma: {
      família: shape.family,
      estilo: shape.style,
      ...(labels.frequency && { [labels.frequency]: shape.frequency }),
      ...(labels.detail && { [labels.detail]: shape.detail }),
      fase: shape.phase,
      distorção: shape.warp,
      "tamanho do centro": shape.centerSize,
      "espessura da moldura": shape.frameThickness,
    },
    acabamento: {
      traço: finish.stroke,
      cor: finish.color,
      fundo: finish.background,
      extremidades: finish.lineEnds,
    },
    composição: {
      camadas: composition.layers,
      espaçamento: composition.spacing,
      cópias: composition.copies,
      rotação: composition.rotation,
      proporção: composition.aspect,
      sobreposição: composition.overlay,
      "escala sobreposta": composition.overlayScale,
      "giro sobreposto": composition.overlayRotation,
    },
    exportar: {
      "fundo transparente": onOff(values.export.transparent),
      resolução: values.export.pngSize,
    },
  };
}

// Controle escondido volta como undefined, e quem aplica as mudanças o ignora.
export function fromPanel(controls: Record<string, unknown>, labels: ShapeLabels) {
  const group = (name: string) => (controls[name] ?? {}) as Record<string, unknown>;
  const forma = group("forma");
  const acabamento = group("acabamento");
  const composicao = group("composição");
  const exportar = group("exportar");
  const keep = controls["manter família"];
  const transparent = exportar["fundo transparente"];

  return {
    seed: controls.semente,
    keepFamily: keep === undefined ? undefined : keep === "on",
    shape: {
      family: forma.família,
      style: forma.estilo,
      frequency: labels.frequency ? forma[labels.frequency] : undefined,
      detail: labels.detail ? forma[labels.detail] : undefined,
      phase: forma.fase,
      warp: forma.distorção,
      centerSize: forma["tamanho do centro"],
      frameThickness: forma["espessura da moldura"],
    },
    finish: {
      stroke: acabamento.traço,
      color: acabamento.cor,
      background: acabamento.fundo,
      lineEnds: acabamento.extremidades,
    },
    composition: {
      layers: composicao.camadas,
      spacing: composicao.espaçamento,
      copies: composicao.cópias,
      rotation: composicao.rotação,
      aspect: composicao.proporção,
      overlay: composicao.sobreposição,
      overlayScale: composicao["escala sobreposta"],
      overlayRotation: composicao["giro sobreposto"],
    },
    export: {
      transparent: transparent === undefined ? undefined : transparent === "on",
      pngSize: exportar.resolução,
    },
  };
}

export function toShapeSettings(values: GeneratorValues): ShapeSettings {
  const cap = values.finish.lineEnds;
  return {
    family: getFamily(values.shape.family).id,
    style: STYLE_OPTIONS.find(({ value }) => value === values.shape.style)?.value ?? "outline",
    frequency: Math.round(values.shape.frequency),
    detail: Math.round(values.shape.detail),
    phase: values.shape.phase,
    warp: values.shape.warp,
    centerSize: values.shape.centerSize,
    frameThickness: values.shape.frameThickness,
    stroke: values.finish.stroke,
    aspect: values.composition.aspect,
    layers: Math.round(values.composition.layers),
    spacing: values.composition.spacing,
    copies: Math.round(values.composition.copies),
    rotation: values.composition.rotation,
    overlay: values.composition.overlay === "none" ? "none" : getFamily(values.composition.overlay).id,
    overlayScale: values.composition.overlayScale,
    overlayRotation: values.composition.overlayRotation,
    cap: cap === "butt" || cap === "square" ? cap : "round",
    color: values.finish.color,
    background: values.finish.background,
  };
}
