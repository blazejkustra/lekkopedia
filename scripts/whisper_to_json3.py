import json
import sys
from pathlib import Path


def to_event(segment):
    start = segment["offsets"]["from"]
    end = segment["offsets"]["to"]
    return {"tStartMs": start, "dDurationMs": max(end - start, 0), "segs": [{"utf8": segment["text"].strip()}]}


def main():
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    segments = json.loads(source.read_text(encoding="utf-8", errors="replace"))["transcription"]
    events = [to_event(segment) for segment in segments if segment["text"].strip()]
    target.write_text(json.dumps({"events": events}, ensure_ascii=False), encoding="utf-8")
    print(f"{target.name}: {len(events)} segments")


if __name__ == "__main__":
    main()
