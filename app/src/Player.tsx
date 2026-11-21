import { useCallback, useRef } from "react";

function sendCommand(iframe: HTMLIFrameElement | null, func: string, args: unknown[] = []) {
  iframe?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
}

export function usePlayer() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const seek = useCallback((seconds: number) => {
    sendCommand(iframeRef.current, "seekTo", [seconds, true]);
    sendCommand(iframeRef.current, "playVideo");
    iframeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  return { iframeRef, seek };
}

type PlayerProps = {
  videoId: string;
  startSeconds: number | null;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
};

export function Player({ videoId, startSeconds, iframeRef }: PlayerProps) {
  const params = new URLSearchParams({ enablejsapi: "1", rel: "0" });
  if (startSeconds !== null) {
    params.set("start", String(Math.floor(startSeconds)));
  }
  return (
    <div className="player">
      <iframe
        ref={iframeRef}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
        title="Odtwarzacz YouTube"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
