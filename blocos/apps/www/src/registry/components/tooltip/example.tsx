"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@blocos/blocks-ui/components/tooltip";
import { PrinterIcon } from "lucide-react";

export default function Example() {
  return (
    <div className="flex justify-center">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" size="icon" aria-label="Imprimir" />}>
            <PrinterIcon />
          </TooltipTrigger>
          <TooltipContent>Imprimir</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
