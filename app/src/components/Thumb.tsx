import { useState, type ReactNode } from "react";

type Stage = "local" | "youtube" | "missing";

const NEXT_STAGE: Record<Stage, Stage> = { local: "youtube", youtube: "missing", missing: "missing" };

type ThumbProps = {
  videoId: string;
  title: string;
  sizes?: string;
  badge?: ReactNode;
  eager?: boolean;
  className?: string;
};

function localSources(videoId: string) {
  const small = `/thumbs/${videoId}-320.webp`;
  return { src: small, srcSet: `${small} 320w, /thumbs/${videoId}-640.webp 640w` };
}

function youtubeSources(videoId: string) {
  return { src: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, srcSet: undefined };
}

function ThumbImage({ videoId, title, sizes = "160px", eager = false }: ThumbProps) {
  const [stage, setStage] = useState<Stage>("local");
  if (stage === "missing") {
    return (
      <span className="thumb-missing" role="img" aria-label={title}>
        LS
      </span>
    );
  }
  const sources = stage === "local" ? localSources(videoId) : youtubeSources(videoId);
  return (
    <img
      src={sources.src}
      srcSet={sources.srcSet}
      sizes={sources.srcSet ? sizes : undefined}
      alt={title}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      width={320}
      height={180}
      onError={() => setStage(NEXT_STAGE[stage])}
    />
  );
}

export function Thumb(props: ThumbProps) {
  return (
    <span className={props.className ? `thumb ${props.className}` : "thumb"}>
      <ThumbImage key={props.videoId} {...props} />
      {props.badge && <span className="thumb-badge">{props.badge}</span>}
    </span>
  );
}
