const SITE_TITLE = "Lekkopedia: archiwum Lekko Stronniczego";

export function documentTitle(name: string | undefined) {
  return name ? `${name}: Lekkopedia` : SITE_TITLE;
}
