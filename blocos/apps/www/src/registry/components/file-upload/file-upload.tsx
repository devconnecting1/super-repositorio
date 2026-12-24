"use client";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@blocos/blocks-ui/components/attachment";
import { Progress } from "@blocos/blocks-ui/components/progress";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { cn } from "cn";
import { CheckIcon, FileIcon, RotateCwIcon, UploadIcon, XIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";

export type UploadHandler = (
  file: File,
  options: { onProgress: (percent: number) => void; signal: AbortSignal },
) => Promise<void>;

export type FileUploadProps = {
  onUpload: UploadHandler;
  /** Tipos aceitos, como no campo de arquivo: "image/*,.pdf". */
  accept?: string;
  /** Limite por arquivo, em bytes. Padrão: 10 MB. */
  maxSize?: number;
  multiple?: boolean;
  label?: string;
  hint?: string;
  className?: string;
};

type Item = {
  id: string;
  file: File;
  status: "uploading" | "done" | "error";
  progress: number | null;
  error?: string;
};

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function accepts(file: File, accept: string) {
  return accept.split(",").some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith(".")) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith("/*")) return file.type.startsWith(rule.slice(0, -1));
    return file.type === rule;
  });
}

export function FileUpload({
  onUpload,
  accept,
  maxSize = 10 * 1024 * 1024,
  multiple = true,
  label = "Arraste os arquivos ou toque para escolher",
  hint,
  className,
}: FileUploadProps) {
  const inputId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const controllers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const active = controllers.current;
    return () => {
      for (const controller of active.values()) controller.abort();
    };
  }, []);

  function update(id: string, change: Partial<Item>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  async function send(id: string, file: File) {
    const controller = new AbortController();
    controllers.current.set(id, controller);
    try {
      await onUpload(file, {
        signal: controller.signal,
        onProgress: (percent) => update(id, { progress: Math.min(100, Math.max(0, percent)) }),
      });
      if (!controller.signal.aborted) update(id, { status: "done", progress: 100 });
    } catch (error) {
      if (!controller.signal.aborted) {
        update(id, { status: "error", error: error instanceof Error ? error.message : "O envio falhou." });
      }
    } finally {
      if (controllers.current.get(id) === controller) controllers.current.delete(id);
    }
  }

  function add(files: FileList | null) {
    if (!files) return;
    const chosen = multiple ? [...files] : [...files].slice(0, 1);
    const added = chosen.map((file): Item => {
      const problem = accept && !accepts(file, accept) ? "Tipo de arquivo não aceito." : null;
      const tooBig = file.size > maxSize ? `Passou de ${formatSize(maxSize)}.` : null;
      const error = problem ?? tooBig;
      const id = crypto.randomUUID();
      return error
        ? { id, file, status: "error", progress: null, error }
        : { id, file, status: "uploading", progress: null };
    });
    if (!multiple) {
      for (const controller of controllers.current.values()) controller.abort();
    }
    setItems((current) => (multiple ? [...current, ...added] : added));
    for (const item of added) {
      if (item.status === "uploading") void send(item.id, item.file);
    }
  }

  function remove(id: string) {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function retry(item: Item) {
    update(item.id, { status: "uploading", progress: null, error: undefined });
    void send(item.id, item.file);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    add(event.dataTransfer.files);
  }

  return (
    <div data-slot="file-upload" className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-4 py-8 text-center transition-colors hover:bg-muted/50 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          dragging && "border-ring bg-muted",
        )}
      >
        <UploadIcon aria-hidden="true" className="size-5 text-muted-foreground" />
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{hint ?? `Até ${formatSize(maxSize)} por arquivo`}</span>
        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      {items.length > 0 && (
        <ul className="flex flex-col gap-2" aria-live="polite">
          {items.map((item) => (
            <li key={item.id}>
              <Attachment state={item.status} className="w-full">
                <AttachmentMedia>
                  {item.status === "uploading" ? (
                    <Spinner aria-label="Enviando" />
                  ) : item.status === "done" ? (
                    <CheckIcon />
                  ) : (
                    <FileIcon />
                  )}
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{item.file.name}</AttachmentTitle>
                  <AttachmentDescription>
                    {item.status === "error"
                      ? item.error
                      : item.status === "done"
                        ? `Enviado · ${formatSize(item.file.size)}`
                        : item.progress === null
                          ? "Enviando"
                          : `Enviando ${Math.round(item.progress)}%`}
                  </AttachmentDescription>
                  {item.status === "uploading" && item.progress !== null && (
                    <Progress value={item.progress} aria-label={`Envio de ${item.file.name}`} className="mt-1" />
                  )}
                </AttachmentContent>
                <AttachmentActions>
                  {item.status === "error" && item.file.size <= maxSize && (!accept || accepts(item.file, accept)) && (
                    <AttachmentAction
                      aria-label={`Tentar enviar ${item.file.name} de novo`}
                      onClick={() => retry(item)}
                    >
                      <RotateCwIcon />
                    </AttachmentAction>
                  )}
                  <AttachmentAction
                    aria-label={`${item.status === "uploading" ? "Cancelar" : "Remover"} ${item.file.name}`}
                    onClick={() => remove(item.id)}
                  >
                    <XIcon />
                  </AttachmentAction>
                </AttachmentActions>
              </Attachment>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
