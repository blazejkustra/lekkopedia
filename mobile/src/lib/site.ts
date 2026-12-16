export const SITE_URL = "https://lekkopedia.blazejkustra.com";

export function thumbUrl(videoId: string, size: 320 | 640 = 320) {
  return `${SITE_URL}/thumbs/${videoId}-${size}.webp`;
}

export function youtubeThumbUrl(videoId: string) {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function siteEpisodeUrl(videoId: string, seconds?: number | null) {
  return seconds === undefined || seconds === null
    ? `${SITE_URL}/odcinek/${videoId}`
    : `${SITE_URL}/odcinek/${videoId}?t=${Math.floor(seconds)}`;
}
