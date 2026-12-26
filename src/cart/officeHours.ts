import { siteConfig } from "@/config/site";

const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;

function clockMinutes(value: string): number | null {
  const match = value.match(CLOCK);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function clockFromMinutes(total: number): string {
  const hour = String(Math.floor(total / 60)).padStart(2, "0");
  const minute = String(total % 60).padStart(2, "0");
  return `${hour}:${minute}`;
}

/** Half-hour IST slots from open through close, matching admin booking clocks. */
export function officeHourTimes(): string[] {
  const start = clockMinutes(siteConfig.officeHours.open);
  const end = clockMinutes(siteConfig.officeHours.close);
  if (start == null || end == null || end < start) return [];
  const times: string[] = [];
  for (let minutes = start; minutes <= end; minutes += 30) {
    times.push(clockFromMinutes(minutes));
  }
  return times;
}

export function isOfficeHourTime(value: string): boolean {
  return officeHourTimes().includes(value);
}

/** 12-hour IST label for a stored shop clock. */
export function officeHourLabel(time: string): string {
  const minutes = clockMinutes(time);
  if (minutes == null) return time;
  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix} ${siteConfig.officeHours.label}`;
}

export function officeHoursRangeLabel(): string {
  return `${officeHourLabel(siteConfig.officeHours.open)}–${officeHourLabel(siteConfig.officeHours.close)}`;
}

/**
 * Shop calendar date plus IST clock, stored on the existing ISO-8601 `…000Z` stamp.
 * Clock digits are IST, same convention as admin `calendarDateToBookingIso`.
 */
export function cartDateTimeTimestamp(day: string, time: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !isOfficeHourTime(time)) return "";
  return `${day}T${time}:00.000Z`;
}

/** Same-day pickup must be on or after delivery, both inside office hours. */
export function officeHourRangeOk(
  deliveryDate: string,
  deliveryTime: string,
  pickupDate: string,
  pickupTime: string,
): boolean {
  if (!isOfficeHourTime(deliveryTime) || !isOfficeHourTime(pickupTime)) return false;
  if (deliveryDate && pickupDate && deliveryDate === pickupDate && pickupTime < deliveryTime) return false;
  return true;
}
