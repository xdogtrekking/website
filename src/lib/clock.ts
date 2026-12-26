/** 12-hour clock with capital AM/PM, for example `9:00 AM`. */
export function formatClock12(hour24: number, minute: number): string {
  if (!Number.isInteger(hour24) || !Number.isInteger(minute) || hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
    return "";
  }
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/** Clock from `HH:MM` or from the time digits of an ISO stamp. */
export function formatClock12FromStamp(value: string): string {
  const match = value.match(/(?:T|^)(\d{2}):(\d{2})/);
  if (!match) return "";
  return formatClock12(Number(match[1]), Number(match[2]));
}

function ordinalDay(day: number): string {
  const teen = day % 100;
  const suffix = teen >= 11 && teen <= 13 ? "th" : day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th";
  return `${day}${suffix}`;
}

/** Ordinal day and short month, no year, for example `27th Dec`. */
export function formatOrdinalDate(year: number, month: number, day: number): string {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    return "";
  }
  const monthName = new Intl.DateTimeFormat("en-IN", { month: "short" }).format(new Date(year, month - 1, day));
  return `${ordinalDay(day)} ${monthName}`;
}

/** Date and time, for example `27th Dec, 10:00 AM`. */
export function formatTableWhen(year: number, month: number, day: number, hour24: number, minute: number): string {
  const date = formatOrdinalDate(year, month, day);
  if (!date) return "";
  const time = formatClock12(hour24, minute);
  return time ? `${date}, ${time}` : date;
}
