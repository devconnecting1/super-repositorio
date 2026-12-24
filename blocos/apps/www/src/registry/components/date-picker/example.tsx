"use client";

import { DatePicker } from "./date-picker";

export default function Example() {
  return (
    <div className="flex justify-center">
      <DatePicker label="Data da visita" defaultValue={new Date(2027, 2, 12)} />
    </div>
  );
}
