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
  return `${day}.${month}.${year}`;
}
