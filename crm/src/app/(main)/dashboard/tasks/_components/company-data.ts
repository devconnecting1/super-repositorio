export interface Task {
  id: string;
  title: string;
  /** "2026-01-31". */
  due?: string;
  doneAt?: string;
}
