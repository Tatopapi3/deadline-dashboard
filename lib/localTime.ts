/** "YYYY-MM-DDTHH:mm" in the viewer's local time, the format <input type="datetime-local"> and the AI routes use. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/**
 * True only for a REAL local "YYYY-MM-DDTHH:mm": `new Date("2026-02-31T09:00")` quietly becomes March 3, so the
 * parts are compared after parsing. Used to validate dates that come from the client or from the model.
 */
export function isRealLocalDateTime(s: unknown): s is string {
  if (typeof s !== "string") return false;
  const m = LOCAL_DATETIME.exec(s);
  if (!m) return false;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const date = new Date(y, mo - 1, d, h, mi);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d && date.getHours() === h && date.getMinutes() === mi;
}
