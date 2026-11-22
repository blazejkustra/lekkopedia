import json
import re
import sys
from pathlib import Path

from transcript_fixes import load_fixer

TARGET_SECONDS = 20
SOFT_MIN_SECONDS = 15
PAUSE_SECONDS = 1.0
NOISE = re.compile(r"\[(muzyka|music|śmiech|oklaski|applause|laughter)\]", re.IGNORECASE)
EPISODE_NUMBER = re.compile(r"\b(?:LS|Lekko Stronniczy)\s*#?\s*(\d{1,4})\b(?![,.]\d)", re.IGNORECASE)


def pick_subtitle_file(subs_dir, video_id):
    for suffix in ("whisper", "pl-orig", "pl"):
        path = subs_dir / f"{video_id}.{suffix}.json3"
        if path.exists():
            return path
    return None


def clean_text(raw):
    text = NOISE.sub(" ", raw.replace("\n", " "))
    return re.sub(r"\s+", " ", text).strip()


def caption_events(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    for event in data.get("events", []):
        text = clean_text("".join(seg.get("utf8", "") for seg in event.get("segs", [])))
        if not text:
            continue
        start = event.get("tStartMs", 0) / 1000
        end = start + event.get("dDurationMs", 0) / 1000
        yield start, end, text


def should_close(segment_start, previous_end, next_start):
    length = next_start - segment_start
    if length >= TARGET_SECONDS:
        return True
    return length >= SOFT_MIN_SECONDS and next_start - previous_end >= PAUSE_SECONDS


def group_into_segments(events):
    segments = []
    current = None
    for start, end, text in events:
        if current and should_close(current["start"], current["end"], start):
            segments.append(current)
            current = None
        if current is None:
            current = {"start": start, "end": end, "words": []}
        current["end"] = max(current["end"], end)
        current["words"].append(text)
    if current:
        segments.append(current)
    return segments


def to_output_segments(segments, fixer):
    output = []
    for index, segment in enumerate(segments):
        end = segment["end"]
        if index + 1 < len(segments):
            end = min(end, segments[index + 1]["start"])
        output.append({
            "start_seconds": round(segment["start"], 2),
            "end_seconds": round(end, 2),
            "text": fixer.fix(" ".join(segment["words"])),
        })
    return output


def build_transcript(subs_dir, video_id, fixer):
    source = pick_subtitle_file(subs_dir, video_id)
    if source is None:
        return None
    segments = to_output_segments(group_into_segments(caption_events(source)), fixer)
    return {"id": video_id, "source": source.name.split(".")[1], "segments": segments}


def read_pipe_file(path, columns):
    rows = {}
    if not path.exists():
        return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            parts = line.split("|", len(columns) - 1)
            rows[parts[0]] = dict(zip(columns, parts))
    return rows


def format_date(yyyymmdd):
    if not yyyymmdd or len(yyyymmdd) != 8:
        return None
    return f"{yyyymmdd[:4]}-{yyyymmdd[4:6]}-{yyyymmdd[6:]}"


def episode_number(*titles):
    for title in titles:
        match = EPISODE_NUMBER.search(title or "")
        if match:
            return int(match.group(1))
    return None


def parse_int(value):
    return int(value) if value and value.isdigit() else None


def view_stats(video_id, exact_stats, flat_views):
    exact = exact_stats.get(video_id, {})
    views = parse_int(exact.get("views")) or parse_int(flat_views.get(video_id, {}).get("views"))
    timestamp = parse_int(exact.get("timestamp"))
    return views, timestamp * 1000 if timestamp else None


def build_episode(row, polish, outline, has_subs, stats, has_thumbnail):
    polish_title = polish.get("title") if polish else None
    title = (outline or {}).get("title") or polish_title
    view_count, published_at = stats
    return {
        "id": row["id"],
        "number": episode_number(title, row["title"]),
        "title": title or row["title"],
        "title_is_polish": bool(title),
        "date": (outline or {}).get("date") or format_date(polish.get("date") if polish else None),
        "duration_seconds": int(row["duration"]),
        "has_subs": has_subs,
        "has_outline": outline is not None,
        "view_count": view_count,
        "published_at": published_at,
        "has_thumbnail": has_thumbnail,
    }


def load_outlines(outlines_dir):
    return {path.stem: json.loads(path.read_text(encoding="utf-8")) for path in outlines_dir.glob("*.json")}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def write_game_pool(path, episodes):
    pool = [
        {"videoId": e["id"], "title": e["title"], "number": e["number"], "date": e["date"], "viewCount": e["view_count"]}
        for e in episodes
        if e["view_count"] is not None and e["date"]
    ]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(pool, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
    subs_dir = root / "subs"
    transcripts_dir = root / "data" / "transcripts"
    transcripts_dir.mkdir(parents=True, exist_ok=True)

    videos = read_pipe_file(root / "all_videos.txt", ["id", "duration", "title"])
    polish_titles = read_pipe_file(root / "meta" / "titles.txt", ["id", "date", "duration", "title"])
    outlines = load_outlines(root / "outlines")
    fixer = load_fixer(root)
    exact_stats = read_pipe_file(root / "data" / "video_stats.txt", ["id", "views", "timestamp", "likes"])
    flat_views = read_pipe_file(root / "meta" / "views_flat.txt", ["id", "views", "timestamp"])
    thumbs_dir = root / "app" / "public" / "thumbs"

    episodes = []
    segment_count = 0
    for video_id, row in videos.items():
        transcript = build_transcript(subs_dir, video_id, fixer)
        if transcript:
            write_json(transcripts_dir / f"{video_id}.json", transcript)
            segment_count += len(transcript["segments"])
        stats = view_stats(video_id, exact_stats, flat_views)
        has_thumbnail = (thumbs_dir / f"{video_id}-320.webp").exists()
        episodes.append(build_episode(row, polish_titles.get(video_id), outlines.get(video_id), transcript is not None, stats, has_thumbnail))

    write_json(root / "data" / "episodes.json", episodes)
    write_game_pool(root / "app" / "public" / "data" / "game-pool.json", episodes)
    with_subs = sum(1 for episode in episodes if episode["has_subs"])
    print(f"episodes {len(episodes)}, transcripts {with_subs}, segments {segment_count}")


if __name__ == "__main__":
    main()
