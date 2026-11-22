import type { CSSProperties } from "react";

const STICKERS = {
  blagam: { width: 228, alt: "Prowadzący błagalnie składa ręce" },
  mysli: { width: 190, alt: "Prowadzący w zamyśleniu" },
  podejrzliwy: { width: 213, alt: "Prowadzący patrzy podejrzliwie" },
  "przewraca-oczami": { width: 213, alt: "Prowadzący przewraca oczami" },
  "rece-skrzyzowane": { width: 215, alt: "Prowadzący z założonymi rękami" },
  "reka-na-czole": { width: 261, alt: "Prowadzący z ręką na czole" },
  "smiech-garnitur": { width: 225, alt: "Prowadzący śmieje się w garniturze" },
  "smiech-mikrofon": { width: 291, alt: "Prowadzący śmieje się z mikrofonem" },
  "smiech-palec": { width: 221, alt: "Prowadzący śmieje się i pokazuje palcem" },
  szok: { width: 224, alt: "Prowadzący w szoku zakrywa usta" },
  tlumaczy: { width: 258, alt: "Prowadzący coś tłumaczy" },
  zachwyt: { width: 202, alt: "Prowadzący zachwycony" },
  zalamany: { width: 193, alt: "Prowadzący załamany" },
  zmeczony: { width: 338, alt: "Prowadzący zmęczony z ręką na głowie" },
} as const;

const SOURCE_HEIGHT = 300;

export type StickerName = keyof typeof STICKERS;

export const STICKER_NAMES = Object.keys(STICKERS) as StickerName[];

type StickerProps = {
  name: StickerName;
  height: number;
  tilt?: number;
  className?: string;
  eager?: boolean;
  decorative?: boolean;
};

export function Sticker({ name, height, tilt = 0, className, eager = false, decorative = true }: StickerProps) {
  const sticker = STICKERS[name];
  const width = Math.round((sticker.width / SOURCE_HEIGHT) * height);
  const style = { "--tilt": `${tilt}deg` } as CSSProperties;
  return (
    <img
      className={className ? `sticker ${className}` : "sticker"}
      src={`/stickers/${name}.webp`}
      alt={decorative ? "" : sticker.alt}
      aria-hidden={decorative || undefined}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      style={style}
    />
  );
}
