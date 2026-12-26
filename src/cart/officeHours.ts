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

/** True when typed text such as `930` or `9:30` matches this office-hour slot. */
export function officeHourMatchesQuery(time: string, query: string): boolean {
  const raw = query.trim().toLowerCase();
  if (!raw) return true;
  const label = officeHourLabel(time).toLowerCase();
  if (label.includes(raw)) return true;

  const wantsPm = raw.includes("pm");
  const wantsAm = raw.includes("am");
  if (wantsPm && !label.includes("pm")) return false;
  if (wantsAm && !label.includes("am")) return false;

  const digits = raw.replace(/\D/g, "");
  if (!digits) return wantsPm || wantsAm;

  const minutes = clockMinutes(time);
  if (minutes == null) return false;
  const hour24 = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, "0");
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const hour12Text = String(hour12);
  const hour24Text = String(hour24);
  const hour24Pad = String(hour24).padStart(2, "0");

  const hourValue = Number(digits);
  const hourQuery = digits.length <= 2 && hourValue >= 9 && hourValue <= 22;

  if (digits.length === 1) {
    return hour12Text === digits || hour12Text.startsWith(digits) || hour24Text === digits;
  }

  if (digits.length === 2) {
    if (hourQuery) {
      return hour12Text === digits || hour24Text === digits || hour24Pad === digits || hour12Text.padStart(2, "0") === digits;
    }
    return hour12 < 10 && digits[0] === hour12Text && minute.startsWith(digits[1] ?? "");
  }

  if (digits.length === 3) {
    const tail = digits.slice(1);
    if ((tail === "00" || tail === "30") && hour12 < 10 && digits[0] === hour12Text) {
      return minute === tail;
    }
    const head = Number(digits.slice(0, 2));
    if (head >= 10 && head <= 22) {
      const hourHit = hour12 === head || hour24 === head;
      return hourHit && minute.startsWith(digits[2] ?? "");
    }
    return false;
  }

  return `${hour24Pad}${minute}` === digits || `${hour12Text.padStart(2, "0")}${minute}` === digits;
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
