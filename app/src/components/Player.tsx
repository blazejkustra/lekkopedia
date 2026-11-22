import { useCallback, useEffect, useRef, useState } from "react";

function post(iframe: HTMLIFrameElement | null, payload: object) {
  iframe?.contentWindow?.postMessage(JSON.stringify(payload), "*");
}

function readCurrentTime(event: MessageEvent) {
  if (typeof event.data !== "string" || !event.origin.includes("youtube")) {
    return null;
  }
  try {
    const time = JSON.parse(event.data)?.info?.currentTime;
    return typeof time === "number" ? Math.floor(time) : null;
  } catch {
    return null;
  }
}

export function useTrackedPlayer(initialSeconds: number | null) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(initialSeconds);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const time = readCurrentTime(event);
      if (time !== null) {
        setCurrentTime(time);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const startListening = useCallback(() => {
    post(iframeRef.current, { event: "listening", id: 1, channel: "widget" });
  }, []);

  const seek = useCallback((seconds: number) => {
    post(iframeRef.current, { event: "command", func: "seekTo", args: [seconds, true] });
    post(iframeRef.current, { event: "command", func: "playVideo", args: [] });
    setCurrentTime(Math.floor(seconds));
  }, []);

  return { iframeRef, currentTime, seek, startListening };
}

type PlayerProps = {
  videoId: string;
  startSeconds: number | null;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  onLoad?: () => void;
  className?: string;
};

export function Player({ videoId, startSeconds, iframeRef, onLoad, className }: PlayerProps) {
  const [initialStart] = useState(startSeconds);
  const params = new URLSearchParams({ enablejsapi: "1", rel: "0", origin: window.location.origin });
  if (initialStart !== null) {
    params.set("start", String(Math.floor(initialStart)));
  }
  return (
    <div className={className}>
      <iframe
        ref={iframeRef}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
        title="Odtwarzacz YouTube"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        onLoad={onLoad}
      />
    </div>
  );
}
