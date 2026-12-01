// Restaurant-time helpers.
// The server may run in any time zone (Vercel uses UTC), but "today", date filters and pickup
// times must follow the restaurant's clock. new Date("2026-12-01T18:00") would use the
// server's zone, which on Vercel stores an 18:00 pickup as 20:00 Finnish time.

export const RESTAURANT_TIME_ZONE = "Europe/Helsinki"

// how far ahead customers may pre-order (checked by the order API, used by the checkout date picker)
export const PRE_ORDER_MAX_DAYS = 30

interface DateParts {
  year: number
  month: number // 1-12
  day: number
}

// difference between the zone's wall-clock time and UTC at a given instant, in ms
function zoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const wallClockAsUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"))
  const instantWholeSeconds = Math.floor(instant.getTime() / 1000) * 1000
  return wallClockAsUtc - instantWholeSeconds
}

// the UTC instant of a wall-clock time in the restaurant's zone (handles summer time)
export function restaurantTimeToDate(
  { year, month, day }: DateParts,
  hour = 0,
  minute = 0,
  timeZone = RESTAURANT_TIME_ZONE
): Date {
  const guess = Date.UTC(year, month - 1, day, hour, minute)
  const firstOffset = zoneOffsetMs(new Date(guess), timeZone)
  let result = guess - firstOffset
  // near a summer-time switch the offset at the result can differ from the guess
  const secondOffset = zoneOffsetMs(new Date(result), timeZone)
  if (secondOffset !== firstOffset) result = guess - secondOffset
  return new Date(result)
}

// the calendar date in the restaurant's zone at a given instant
export function restaurantDateOf(instant: Date = new Date(), timeZone = RESTAURANT_TIME_ZONE): DateParts {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(instant)
    .split("-")
    .map(Number)
  return { year, month, day }
}

// [start, end) of a restaurant calendar day as UTC instants
export function restaurantDayRange(date: DateParts): { start: Date; end: Date } {
  return {
    start: restaurantTimeToDate(date),
    end: restaurantTimeToDate({ ...date, day: date.day + 1 }), // Date.UTC rolls over month ends
  }
}

// parses "YYYY-MM-DD"; null if it isn't a real date
export function parseDateOnly(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  const check = new Date(Date.UTC(year, month - 1, day))
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null
  return { year, month, day }
}

// parses "YYYY-MM-DDTHH:mm" as restaurant wall-clock time; null if invalid
export function parseRestaurantDateTime(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const date = parseDateOnly(match[1])
  const hour = Number(match[2])
  const minute = Number(match[3])
  if (!date || hour > 23 || minute > 59) return null
  return restaurantTimeToDate(date, hour, minute)
}

// "YYYY-MM-DD" for a restaurant calendar date, optionally shifted by whole days
export function formatRestaurantDate(date: DateParts, addDays = 0): string {
  const shifted = new Date(Date.UTC(date.year, date.month - 1, date.day + addDays))
  return shifted.toISOString().slice(0, 10)
}
