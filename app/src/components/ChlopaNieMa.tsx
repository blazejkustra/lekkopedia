import type { ReactNode } from "react";
import { CHLOPA_ORIGIN } from "../lib/lore.ts";
import { Link, paths } from "../lib/router.tsx";

type ChlopaNieMaProps = {
  title?: string;
  children?: ReactNode;
};

export function ChlopaNieMa({ title = "Chłopa nie ma.", children }: ChlopaNieMaProps) {
  return (
    <div className="chlopa">
      <p className="chlopa-title">{title}</p>
      {children && <div className="chlopa-body">{children}</div>}
      <p className="chlopa-origin">
        <Link href={paths.episode(CHLOPA_ORIGIN.videoId, CHLOPA_ORIGIN.seconds)}>Skąd to się wzięło</Link>
        <span> · {CHLOPA_ORIGIN.title}, 6:50</span>
      </p>
    </div>
  );
}
