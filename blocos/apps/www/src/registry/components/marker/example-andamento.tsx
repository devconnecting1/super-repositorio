"use client";

import { Marker, MarkerContent, MarkerIcon } from "@blocos/blocks-ui/components/marker";
import { Spinner } from "@blocos/blocks-ui/components/spinner";
import { FileTextIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Marker role="status">
        <MarkerIcon>
          <Spinner aria-label="Aguarde" />
        </MarkerIcon>
        <MarkerContent>Rafael está digitando</MarkerContent>
      </Marker>
      <Marker render={<a href="#proposta" />}>
        <MarkerIcon>
          <FileTextIcon />
        </MarkerIcon>
        <MarkerContent>Proposta enviada: abrir</MarkerContent>
      </Marker>
    </div>
  );
}
