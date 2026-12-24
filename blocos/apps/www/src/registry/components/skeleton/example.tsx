import { Skeleton } from "@blocos/blocks-ui/components/skeleton";

export default function Example() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-busy="true" aria-label="Carregando">
      {[0, 1, 2].map((linha) => (
        <div key={linha} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full bg-card" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-2/3 bg-card" />
            <Skeleton className="h-3 w-1/3 bg-card" />
          </div>
        </div>
      ))}
    </div>
  );
}
