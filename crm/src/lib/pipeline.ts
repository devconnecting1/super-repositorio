// Etapas e origens de cada empresa. Sem nada escrito pelo dono, valem as do segmento (src/data/segments.ts).
import { z } from "zod";

import { findSegment, type Segment, type SegmentId } from "@/data/segments";
import { searchable } from "@/lib/utils";

export const STAGE_LIMITS = { min: 2, max: 8, name: 40 };
export const ORIGIN_LIMITS = { min: 1, max: 12, name: 60 };

export interface Limits {
  min: number;
  max: number;
  name: number;
}

/** Uma linha da tela: o nome e, se ela já existia, o nome com que estava salva. */
export interface NameRow {
  was: string | null;
  name: string;
}

export interface OwnPipeline {
  stages?: string[] | null;
  origins?: string[] | null;
}

/** As listas guardadas no banco. Fora do formato, valem as do segmento. */
export function namesSchema(limits: Limits) {
  return z.array(z.string().trim().min(1).max(limits.name)).min(limits.min).max(limits.max);
}

/** As linhas que vêm da tela, com as mesmas regras no navegador e no servidor. */
export function rowsSchema(limits: Limits) {
  const name = z.string().trim().min(1, "Dê um nome.").max(limits.name, `Use no máximo ${limits.name} caracteres.`);
  return z
    .array(z.object({ was: z.string().nullable(), name }))
    .min(limits.min, `Deixe pelo menos ${limits.min}.`)
    .max(limits.max, `São no máximo ${limits.max}.`)
    .superRefine((rows, context) => {
      const seen = new Set<string>();
      rows.forEach((row, index) => {
        const key = searchable(row.name);
        if (seen.has(key)) context.addIssue({ code: "custom", message: "Já existe esse nome.", path: [index, "name"] });
        seen.add(key);
      });
    });
}

/**
 * O que gravar: a lista nova (null quando é igual à do segmento) e o que mudou de nome.
 * Recusa dar a uma linha o nome de outra que está saindo, porque as pessoas das duas se misturariam.
 */
export function planNames(
  rows: NameRow[],
  saved: string[],
  fromSigra: string[],
): { error: string } | { value: string[] | null; renames: Record<string, string> } {
  const names = rows.map((row) => row.name);
  const kept = new Set(rows.map((row) => row.was));
  const removed = saved.filter((name) => !kept.has(name)).map(searchable);
  const renames: Record<string, string> = {};
  for (const { was, name } of rows) {
    if (!was || was === name || !saved.includes(was)) continue;
    if (removed.includes(searchable(name))) {
      return { error: `"${name}" é o nome de um item que você está tirando. Salve sem ele antes de usar esse nome.` };
    }
    renames[was] = name;
  }
  const same = JSON.stringify(names) === JSON.stringify(fromSigra);
  return { value: same ? null : names, renames };
}

/** O segmento da conta, já com as etapas e as origens da empresa. */
export function companySegment(id: SegmentId | null, own?: OwnPipeline | null): Segment {
  const segment = findSegment(id);
  if (!own?.stages && !own?.origins) return segment;
  return {
    ...segment,
    stages: own.stages ?? segment.stages,
    channels: own.origins?.map((name) => ({ id: name, name })) ?? segment.channels,
  };
}

/** Quantas pessoas há em cada etapa. Quem ficou numa etapa que saiu aparece junto, em "Outras etapas". */
export function stageBars(stages: string[], people: { stage: string }[]) {
  const bars = stages.map((stage) => ({ label: stage, value: people.filter((p) => p.stage === stage).length }));
  const others = people.filter((person) => !stages.includes(person.stage)).length;
  return others > 0 ? [...bars, { label: "Outras etapas", value: others }] : bars;
}
