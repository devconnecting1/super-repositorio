"use client";

import { type ChangeEvent, useEffect, useRef, useState, useTransition } from "react";

import { Camera, ChevronLeft, ChevronRight, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { type Covers, MAX_PHOTOS, PHOTOS_BUCKET, type Photo, shrinkPhoto } from "@/lib/photos";
import { addPhoto, deletePhoto, listPhotos, preparePhoto, setCover } from "@/server/photo-actions";

/** A capa na lista, ou o convite para colocar fotos. */
export function CoverButton({ name, cover, onClick }: { name: string; cover?: Covers[string]; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={cover ? `Ver fotos de ${name} (${cover.count})` : `Colocar fotos em ${name}`}
      className="bg-muted focus-visible:ring-ring/50 relative h-14 w-18 shrink-0 overflow-hidden rounded-md border outline-none focus-visible:ring-3"
    >
      {cover?.url ? (
        // Link assinado e temporário do Storage: o otimizador de imagens do Next não se aplica.
        // biome-ignore lint/performance/noImgElement: imagem privada com link temporário
        <img src={cover.url} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <Camera aria-hidden className="text-muted-foreground mx-auto size-5" />
      )}
      {cover && cover.count > 1 && (
        <span className="absolute right-0.5 bottom-0.5 rounded bg-black/70 px-1 text-[10px] text-white tabular-nums">
          {cover.count}
        </span>
      )}
    </button>
  );
}

/** Envia uma foto: reduz no aparelho, manda direto para o depósito e anota no imóvel. */
async function send(recordId: string, file: File): Promise<string | null> {
  const blob = await shrinkPhoto(file);
  if (!blob) return `Não consegui abrir ${file.name}. Use uma foto JPG, PNG ou WebP.`;

  const ticket = await preparePhoto({ recordId, size: blob.size });
  if (!ticket.ok) return ticket.error;
  const { createClient } = await import("@supabase/supabase-js");
  const storage = createClient(ticket.url, ticket.key, { auth: { persistSession: false, autoRefreshToken: false } });
  const sent = await storage.storage
    .from(PHOTOS_BUCKET)
    .uploadToSignedUrl(ticket.path, ticket.token, blob, { contentType: "image/jpeg" });
  if (sent.error) return `Não consegui enviar ${file.name}.`;

  const added = await addPhoto({ recordId, path: ticket.path });
  return added.ok ? null : added.error;
}

/** Uma foto grande, passando para a anterior e a próxima. */
function Viewer({
  photo,
  at,
  total,
  onMove,
}: {
  photo: Photo;
  at: number;
  total: number;
  /** null volta para a grade. */
  onMove: (index: number | null) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* biome-ignore lint/performance/noImgElement: imagem privada com link temporário */}
      <img src={photo.url} alt={`Foto ${at + 1}`} className="max-h-[60dvh] w-full rounded-lg object-contain" />
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => onMove(null)}>
          Voltar às fotos
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Foto anterior"
            onClick={() => onMove((at - 1 + total) % total)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className="text-muted-foreground text-sm tabular-nums">
            {at + 1} de {total}
          </span>
          <Button variant="outline" size="icon" aria-label="Próxima foto" onClick={() => onMove((at + 1) % total)}>
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Gallery({
  photos,
  busy,
  onView,
  onCover,
  onRemove,
}: {
  /** null enquanto carrega. */
  photos: Photo[] | null;
  busy: boolean;
  onView: (index: number) => void;
  onCover: (photo: Photo) => void;
  onRemove: (photo: Photo) => void;
}) {
  if (photos === null) {
    return (
      <div className="flex justify-center p-8">
        <Spinner />
      </div>
    );
  }
  if (photos.length === 0) {
    return (
      <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
        Este imóvel ainda não tem fotos.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((photo, index) => (
        <li key={photo.id} className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onView(index)}
            aria-label={`Ampliar a foto ${index + 1}`}
            className="bg-muted focus-visible:ring-ring/50 aspect-4/3 overflow-hidden rounded-lg border outline-none focus-visible:ring-3"
          >
            {/* biome-ignore lint/performance/noImgElement: imagem privada com link temporário */}
            <img src={photo.url} alt="" loading="lazy" className="size-full object-cover" />
          </button>
          <div className="flex items-center justify-between gap-1">
            {index === 0 ? (
              <Badge variant="secondary">Capa</Badge>
            ) : (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => onCover(photo)}>
                Usar como capa
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={busy}
              aria-label={`Apagar a foto ${index + 1}`}
              onClick={() => onRemove(photo)}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Todas as fotos de um imóvel: colocar, ver, escolher a capa e apagar. */
export function PhotosDialog({ record, onClose }: { record: { id: string; name: string }; onClose: () => void }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [progress, setProgress] = useState("");
  const [viewing, setViewing] = useState<number | null>(null);
  const [removing, setRemoving] = useState<Photo | null>(null);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const busy = pending || progress !== "";

  async function load() {
    const result = await listPhotos(record.id).catch(() => null);
    if (result?.ok) return setPhotos(result.photos);
    toast.error(result?.error ?? "Sem conexão com o servidor. Tente de novo.");
    setPhotos((current) => current ?? []);
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: carrega uma vez para cada imóvel
  useEffect(() => {
    void load();
  }, [record.id]);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = "";
    if (files.length === 0) return;
    const room = MAX_PHOTOS - (photos?.length ?? 0);
    if (files.length > room) toast.error(`Cada imóvel guarda até ${MAX_PHOTOS} fotos.`);

    for (const [index, file] of files.slice(0, room).entries()) {
      setProgress(`Enviando ${index + 1} de ${Math.min(files.length, room)}...`);
      const problem = await send(record.id, file).catch(() => "Sem conexão com o servidor. Tente de novo.");
      if (problem) {
        toast.error(problem);
        break;
      }
      await load();
    }
    setProgress("");
  }

  function change(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (!result?.ok) toast.error(result?.error ?? "Sem conexão com o servidor. Tente de novo.");
      await load();
    });
  }

  const current = viewing === null ? undefined : photos?.[viewing];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="pr-6">Fotos de {record.name}</DialogTitle>
          <DialogDescription>A primeira é a capa. Até {MAX_PHOTOS} fotos por imóvel.</DialogDescription>
        </DialogHeader>

        {current && photos && viewing !== null ? (
          <Viewer photo={current} at={viewing} total={photos.length} onMove={setViewing} />
        ) : (
          <Gallery
            photos={photos}
            busy={busy}
            onView={setViewing}
            onCover={(photo) => change(() => setCover(photo.id))}
            onRemove={setRemoving}
          />
        )}

        {current === undefined && (
          <DialogFooter>
            <input
              ref={input}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={choose}
            />
            <Button
              disabled={busy || photos === null || photos.length >= MAX_PHOTOS}
              onClick={() => input.current?.click()}
            >
              <ImagePlus aria-hidden data-icon="inline-start" />
              {progress || "Adicionar fotos"}
            </Button>
          </DialogFooter>
        )}

        <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Apagar esta foto?</AlertDialogTitle>
              <AlertDialogDescription>Some da conta da empresa e não dá para desfazer.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  const photo = removing;
                  if (photo) change(() => deletePhoto(photo.id));
                }}
              >
                Apagar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
