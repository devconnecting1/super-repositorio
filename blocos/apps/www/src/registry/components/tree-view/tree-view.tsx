"use client";

import { cn } from "cn";
import { ChevronRightIcon, FileIcon, FolderIcon } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

export type TreeNode = { id: string; label: string; children?: TreeNode[] };

export type TreeViewProps = {
  nodes: TreeNode[];
  label: string;
  defaultExpanded?: string[];
  selected?: string;
  onSelect?: (node: TreeNode) => void;
  className?: string;
};

type Row = { node: TreeNode; level: number; parent?: string };

export function TreeView({ nodes, label, defaultExpanded = [], selected, onSelect, className }: TreeViewProps) {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  const [current, setCurrent] = useState(selected ?? nodes[0]?.id);
  const [chosen, setChosen] = useState(selected);
  const items = useRef(new Map<string, HTMLDivElement>());

  const rows: Row[] = [];
  (function walk(list: TreeNode[], level: number, parent?: string) {
    for (const node of list) {
      rows.push({ node, level, parent });
      if (node.children && expanded.has(node.id)) walk(node.children, level + 1, node.id);
    }
  })(nodes, 1);

  function focus(id: string | undefined) {
    if (!id) return;
    setCurrent(id);
    items.current.get(id)?.focus();
  }

  function toggle(id: string, open = !expanded.has(id)) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function activate(node: TreeNode) {
    if (node.children) toggle(node.id);
    setChosen(node.id);
    onSelect?.(node);
  }

  function onKeyDown(event: KeyboardEvent, { node, parent }: Row) {
    const index = rows.findIndex((row) => row.node.id === node.id);
    const actions: Record<string, () => void> = {
      ArrowDown: () => focus(rows[index + 1]?.node.id),
      ArrowUp: () => focus(rows[index - 1]?.node.id),
      Home: () => focus(rows[0]?.node.id),
      End: () => focus(rows.at(-1)?.node.id),
      ArrowRight: () => {
        if (!node.children) return;
        if (expanded.has(node.id)) focus(node.children[0]?.id);
        else toggle(node.id, true);
      },
      ArrowLeft: () => (node.children && expanded.has(node.id) ? toggle(node.id, false) : focus(parent)),
      Enter: () => activate(node),
      " ": () => activate(node),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  const tabStop = rows.some((row) => row.node.id === current) ? current : rows[0]?.node.id;

  return (
    <div role="tree" aria-label={label} className={cn("flex w-full flex-col text-sm", className)}>
      {rows.map((row) => {
        const { node, level } = row;
        const folder = Boolean(node.children);
        return (
          <div
            key={node.id}
            ref={(element) => {
              if (element) items.current.set(node.id, element);
              else items.current.delete(node.id);
            }}
            role="treeitem"
            aria-level={level}
            aria-expanded={folder ? expanded.has(node.id) : undefined}
            aria-selected={chosen === node.id}
            tabIndex={tabStop === node.id ? 0 : -1}
            style={{ paddingLeft: `${(level - 1) * 1 + 0.5}rem` }}
            className="flex cursor-pointer items-center gap-2 rounded-md py-1.5 pr-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-muted aria-selected:font-medium"
            onClick={() => {
              setCurrent(node.id);
              activate(node);
            }}
            onKeyDown={(event) => onKeyDown(event, row)}
          >
            <ChevronRightIcon
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0 transition-transform motion-reduce:transition-none",
                !folder && "invisible",
                expanded.has(node.id) && "rotate-90",
              )}
            />
            {folder ? (
              <FolderIcon aria-hidden="true" className="size-4 shrink-0" />
            ) : (
              <FileIcon aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span className="truncate">{node.label}</span>
          </div>
        );
      })}
    </div>
  );
}
