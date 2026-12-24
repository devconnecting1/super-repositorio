"use client";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@blocos/blocks-ui/components/carousel";

export default function Example() {
  return (
    <Carousel className="mx-auto w-full max-w-64" opts={{ loop: true }}>
      <CarouselContent>
        {["Sala", "Cozinha", "Quarto", "Varanda"].map((comodo) => (
          <CarouselItem key={comodo}>
            <div className="flex aspect-square items-center justify-center rounded-lg border bg-card text-lg font-light">
              {comodo}
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="-left-4" aria-label="Foto anterior" />
      <CarouselNext className="-right-4" aria-label="Próxima foto" />
    </Carousel>
  );
}
