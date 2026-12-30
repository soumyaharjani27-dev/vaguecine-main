/** Collapses rapid edits to one save per project. */
const pending = new Map<string, { timer: ReturnType<typeof setTimeout>; run: () => void }>();

export function cancelSave(id: string): void {
  clearTimeout(pending.get(id)?.timer);
  pending.delete(id);
}

export function scheduleSave(id: string, run: () => void, delayMs = 800): void {
  cancelSave(id);
  const timer = setTimeout(() => {
    pending.delete(id);
    run();
  }, delayMs);
  pending.set(id, { timer, run });
}

export function flushSaves(): void {
  for (const [id, { run }] of [...pending]) {
    cancelSave(id);
    run();
  }
}
