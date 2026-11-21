import type { MouseEvent } from "react";
import { formatTimestamp, youtubeUrl } from "./format.ts";

function isPlainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

type TimeLinkProps = {
  videoId: string;
  seconds: number;
  onSeek?: (seconds: number) => void;
};

export function TimeLink({ videoId, seconds, onSeek }: TimeLinkProps) {
  const handleClick = (event: MouseEvent) => {
    if (onSeek && isPlainClick(event)) {
      event.preventDefault();
      onSeek(seconds);
    }
  };
  return (
    <a className="timestamp" href={youtubeUrl(videoId, seconds)} onClick={handleClick} target="_blank" rel="noreferrer">
      {formatTimestamp(seconds)}
    </a>
  );
}
