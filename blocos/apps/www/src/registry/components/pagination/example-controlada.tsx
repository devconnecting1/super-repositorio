"use client";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@blocos/blocks-ui/components/pagination";
import { useState } from "react";

export default function Example() {
  const [pagina, setPagina] = useState(2);
  const ir = (numero: number) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setPagina(Math.min(3, Math.max(1, numero)));
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <Pagination aria-label="Páginas de clientes">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href="#" text="Anterior" aria-label="Página anterior" onClick={ir(pagina - 1)} />
          </PaginationItem>
          {[1, 2, 3].map((numero) => (
            <PaginationItem key={numero}>
              <PaginationLink href="#" isActive={numero === pagina} onClick={ir(numero)}>
                {numero}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext href="#" text="Próxima" aria-label="Próxima página" onClick={ir(pagina + 1)} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      <p role="status" className="text-sm text-muted-foreground">
        Página {pagina} de 3
      </p>
    </div>
  );
}
