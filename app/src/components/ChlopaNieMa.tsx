import type { ReactNode } from "react";
import { CHLOPA_ORIGIN } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";
import { Sticker } from "./Sticker.tsx";

type ChlopaNieMaProps = {
  title?: string;
  children?: ReactNode;
};

export function ChlopaNieMa({ title = "Chłopa nie ma.", children }: ChlopaNieMaProps) {
  return (
    <div className="chlopa">
      <Sticker name="przewraca-oczami" height={110} tilt={7} className="chlopa-sticker" />
      <p className="chlopa-title">{title}</p>
      {children && <div className="chlopa-body">{children}</div>}
      <ChlopaOrigin />
    </div>
  );
}

export function ChlopaOrigin() {
  return (
    <p className="chlopa-origin">
      <Link href={paths.episode(CHLOPA_ORIGIN.videoId, CHLOPA_ORIGIN.seconds)}>Skąd to się wzięło</Link>
      <span>: „{CHLOPA_ORIGIN.title}”, 6:50</span>
    </p>
  );
}
