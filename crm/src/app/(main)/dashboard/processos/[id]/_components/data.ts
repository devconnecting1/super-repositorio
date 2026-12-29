import type { RecordItem } from "../../../_components/records/data";

/** Um andamento anotado à mão. */
export interface ProcessNote {
  id: string;
  /** "2026-01-31", o dia em que aconteceu. */
  day: string;
  body: string;
  createdAt: string;
}

export interface ProcessData {
  process: RecordItem;
  deadlines: RecordItem[];
  notes: ProcessNote[];
}
