import sys
from pathlib import Path

MIN_DURATION_SECONDS = 60
MIN_CHARS_PER_MINUTE = 20


def read_titles(path):
    rows = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            video_id, _, duration, title = line.split("|", 3)
            rows.append((video_id, int(duration), title))
    return rows


def transcript_chars(transcripts_dir, video_id):
    path = transcripts_dir / f"{video_id}.txt"
    return len(path.read_text(encoding="utf-8")) if path.exists() else 0


def main():
    titles_path, transcripts_dir = Path(sys.argv[1]), Path(sys.argv[2])
    for video_id, duration, title in read_titles(titles_path):
        if duration < MIN_DURATION_SECONDS:
            continue
        if transcript_chars(transcripts_dir, video_id) < MIN_CHARS_PER_MINUTE * duration / 60:
            print(f"{video_id}|{duration}|{title}")


if __name__ == "__main__":
    main()
