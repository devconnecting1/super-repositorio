export interface Task {
  id: string;
  title: string;
  /** "2026-01-31". */
  due?: string;
  doneAt?: string;
  /** A pessoa de quem a tarefa é o próximo passo. */
  clientId?: string;
}
