import { MODULES } from "@/data/modules";
import type { ProductId } from "@/data/products";
import { findSegment, type SegmentId } from "@/data/segments";
import { clientMenu } from "@/lib/access";

/** Diz se o segmento (e o tamanho da equipe) tem uma tela, pelo endereço dela. Com hidden, saem as desligadas. */
export function modulesOf(
  segmentId: SegmentId,
  teamSize: string | null,
  hidden: readonly string[] = [],
  products?: readonly ProductId[],
) {
  const menu = clientMenu(findSegment(segmentId), teamSize, hidden, products);
  const urls = new Set([...menu.core, ...menu.extras].map((name) => MODULES[name]?.url));
  return (url: string) => urls.has(url);
}
