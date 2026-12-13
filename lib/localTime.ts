/** "YYYY-MM-DDTHH:mm" in the viewer's local time, the format <input type="datetime-local"> and the AI routes use. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
