"use client";

import { Button } from "@blocos/blocks-ui/components/button";
import { Calendar } from "@blocos/blocks-ui/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@blocos/blocks-ui/components/popover";
import { cn } from "cn";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { ptBR as ptBRCalendar } from "react-day-picker/locale";

export type DatePickerProps = {
  label: string;
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (value: Date | undefined) => void;
  placeholder?: string;
  className?: string;
};

export function DatePicker({
  label,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Escolher data",
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue);
  const date = value ?? inner;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("w-64 justify-start bg-card font-normal", !date && "text-muted-foreground", className)}
          />
        }
        aria-label={`${label}: ${date ? format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : placeholder}`}
      >
        <CalendarIcon aria-hidden="true" />
        {date ? format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR }) : placeholder}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={ptBRCalendar}
          selected={date}
          defaultMonth={date}
          onSelect={(next) => {
            setInner(next);
            onValueChange?.(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
