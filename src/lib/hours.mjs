const ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_MS = 1440;
const WEEK = ORDER.length * DAY_MS;

export function shiftsOf(row) {
  if (!row || row.closed) return [];
  const list = Array.isArray(row.shifts)
    ? row.shifts
    : row.open && row.close
      ? [{ open: row.open, close: row.close }]
      : [];
  return list.filter((shift) => shift.open && shift.close && shift.open !== shift.close);
}

export function parseHHMM(value) {
  const [h, m] = String(value).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function formatClock(hhmm) {
  const total = parseHHMM(hhmm);
  if (total == null) return hhmm;
  let h = Math.floor(total / 60);
  const m = total % 60;
  const suffix = h >= 12 ? "pm" : "am";
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function weekdayKey(date, timeZone = "Asia/Kolkata") {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" })
    .format(date)
    .toLowerCase();
}

export function minutesInZone(date, timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  let h = Number(parts.find((part) => part.type === "hour")?.value);
  const m = Number(parts.find((part) => part.type === "minute")?.value);
  if (h === 24) h = 0;
  return h * 60 + m;
}

function intervals(hours) {
  const list = [];
  ORDER.forEach((day, index) => {
    const row = hours.find((item) => item.day === day);
    for (const shift of shiftsOf(row)) {
      const open = parseHHMM(shift.open);
      const close = parseHHMM(shift.close);
      if (open == null || close == null) continue;
      const start = index * DAY_MS + open;
      let end = index * DAY_MS + close;
      if (close <= open) end += DAY_MS;
      list.push({ start, end, day, open: shift.open, close: shift.close });
    }
  });
  return list;
}

function covering(pos, list) {
  const p = ((pos % WEEK) + WEEK) % WEEK;
  for (const item of list) {
    if (p >= item.start && p < item.end) return item;
    if (item.end > WEEK && p < item.end % WEEK) return item;
  }
  return null;
}

function nextOpening(pos, list) {
  if (!list.length) return null;
  const p = ((pos % WEEK) + WEEK) % WEEK;
  let best = null;
  for (const item of list) {
    let at = item.start;
    if (at <= p) at += WEEK;
    if (!best || at < best.at) best = { at, item };
  }
  return best;
}

/**
 * Open/closed for a static site, calculated in IST.
 * `next.when` is "today", "tomorrow", or "weekday".
 */
export function getStatus(date, hours, timeZone = "Asia/Kolkata") {
  const today = weekdayKey(date, timeZone);
  const pos = ORDER.indexOf(today) * DAY_MS + minutesInZone(date, timeZone);
  const list = intervals(hours);
  const now = covering(pos, list);
  if (now) {
    return { open: true, today, closeTime: formatClock(now.close), next: null };
  }
  const upcoming = nextOpening(pos, list);
  if (!upcoming) return { open: false, today, closeTime: null, next: null };
  const openDay = ORDER[Math.floor((upcoming.at % WEEK) / DAY_MS)];
  const nowDay = Math.floor(pMod(pos) / DAY_MS);
  const openIndex = ORDER.indexOf(openDay);
  let diff = openIndex - nowDay;
  if (upcoming.at >= WEEK) diff = openIndex + ORDER.length - nowDay;
  const when = diff <= 0 ? "today" : diff === 1 ? "tomorrow" : "weekday";
  return {
    open: false,
    today,
    closeTime: null,
    next: { when, day: openDay, time: formatClock(upcoming.item.open) },
  };
}

function pMod(pos) {
  return ((pos % WEEK) + WEEK) % WEEK;
}

export function statusText(status, phrases, dayNames) {
  if (status.open) return phrases.open.replace("{time}", status.closeTime);
  if (!status.next) return phrases.closed;
  if (status.next.when === "today") return phrases.closedToday.replace("{time}", status.next.time);
  if (status.next.when === "tomorrow") return phrases.closedTomorrow.replace("{time}", status.next.time);
  return phrases.closedDay
    .replace("{day}", dayNames[status.next.day])
    .replace("{time}", status.next.time);
}
