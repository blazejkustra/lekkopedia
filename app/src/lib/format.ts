export function formatTimestamp(totalSeconds: number) {
  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${rest}`;
  }
  return `${minutes}:${rest}`;
}

export function youtubeUrl(videoId: string, seconds: number) {
  return `https://youtu.be/${videoId}?t=${Math.floor(seconds)}`;
}

export function formatDate(date: string | undefined) {
  if (!date) {
    return "";
  }
  const [year, month, day] = date.split("-");
  if (!day) {
    return month ? `${month}.${year}` : year;
  }
  return `${day}.${month}.${year}`;
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("pl-PL").format(value);
}

function plural(count: number, one: string, few: string, many: string) {
  if (count === 1) {
    return one;
  }
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return few;
  }
  return many;
}

export function countLabel(count: number, one: string, few: string, many: string) {
  return `${formatNumber(count)} ${plural(count, one, few, many)}`;
}

export function episodesLabel(count: number) {
  return countLabel(count, "odcinek", "odcinki", "odcinków");
}

export function inEpisodesLabel(count: number) {
  return `w ${countLabel(count, "odcinku", "odcinkach", "odcinkach")}`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatAgo(ms: number) {
  if (ms < HOUR) {
    return `${countLabel(Math.max(1, Math.floor(ms / MINUTE)), "minutę", "minuty", "minut")} temu`;
  }
  if (ms < DAY) {
    return `${countLabel(Math.floor(ms / HOUR), "godzinę", "godziny", "godzin")} temu`;
  }
  const days = Math.floor(ms / DAY);
  return days === 1 ? "wczoraj" : `${countLabel(days, "dzień", "dni", "dni")} temu`;
}

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function minutesLabel(seconds: number) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

export function yearOf(date: string | undefined) {
  return date ? Number(date.slice(0, 4)) : null;
}

export function formatLongDate(date: string | undefined) {
  if (!date || date.length < 10) {
    return formatDate(date);
  }
  return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
}
