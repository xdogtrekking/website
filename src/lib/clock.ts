/** 12-hour clock with lowercase am/pm, for example `9:00 am`. */
export function formatClock12(hour24: number, minute: number): string {
  if (!Number.isInteger(hour24) || !Number.isInteger(minute) || hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
    return "";
  }
  const suffix = hour24 >= 12 ? "pm" : "am";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/** Clock from `HH:MM` or from the time digits of an ISO stamp. */
export function formatClock12FromStamp(value: string): string {
  const match = value.match(/(?:T|^)(\d{2}):(\d{2})/);
  if (!match) return "";
  return formatClock12(Number(match[1]), Number(match[2]));
}
