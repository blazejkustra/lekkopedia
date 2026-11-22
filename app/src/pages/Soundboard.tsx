import { useRef, useState } from "react";
import { useSoundboard, useSoundboardPreview } from "../data/planned.ts";
import type { SoundClip } from "../data/types.ts";
import { formatTimestamp } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";
import { NotFound } from "./NotFound.tsx";

function isPreviewRequested() {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).has("podglad");
}

function youtubeClipUrl(clip: SoundClip) {
  const start = Math.floor(clip.startSeconds);
  const params = new URLSearchParams({ autoplay: "1", start: String(start), end: String(start + Math.ceil(clip.durationSeconds)), controls: "0" });
  return `https://www.youtube-nocookie.com/embed/${clip.episode.videoId}?${params}`;
}

function useClipPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<SoundClip | null>(null);
  const stop = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
  };
  const play = (clip: SoundClip) => {
    stop();
    setPlaying(clip);
    if (!clip.url) {
      return;
    }
    const audio = new Audio(clip.url);
    audio.addEventListener("ended", () => setPlaying(null));
    audioRef.current = audio;
    void audio.play();
  };
  return { playing, play, stop };
}

function padSize(label: string) {
  if (label.length > 28) {
    return "pad pad-wide";
  }
  return label.length < 14 ? "pad pad-small" : "pad";
}

function Board({ clips, preview }: { clips: SoundClip[]; preview: boolean }) {
  const { playing, play, stop } = useClipPlayer();
  return (
    <div className="page">
      <h1>Soundboard</h1>
      <p className="lead">Kliknij i odtwórz. Każdy dźwięk prowadzi też do swojego momentu w odcinku.</p>
      {preview && <p className="notice">Podgląd. Klipy grają z YouTube, a strona jest ukryta, dopóki prowadzący się nie zgodzą.</p>}
      <div className="pads">
        {clips.map((clip) => (
          <div key={clip._id} className={playing?._id === clip._id ? `${padSize(clip.label)} is-playing` : padSize(clip.label)}>
            <button type="button" onClick={() => (playing?._id === clip._id ? stop() : play(clip))} aria-pressed={playing?._id === clip._id}>
              {clip.label}
            </button>
            <Link href={paths.episode(clip.episode.videoId, clip.startSeconds)} title={clip.episode.title}>
              {formatTimestamp(clip.startSeconds)}
            </Link>
          </div>
        ))}
      </div>
      {playing && !playing.url && (
        <iframe className="clip-frame" src={youtubeClipUrl(playing)} title={`Odtwarzanie: ${playing.label}`} allow="autoplay" />
      )}
    </div>
  );
}

export function Soundboard() {
  const clips = useSoundboard();
  const previewRequested = isPreviewRequested();
  const preview = useSoundboardPreview();
  if (clips && clips.length > 0) {
    return <Board clips={clips} preview={false} />;
  }
  if (previewRequested && preview) {
    return <Board clips={preview} preview />;
  }
  return clips ? <NotFound /> : null;
}
