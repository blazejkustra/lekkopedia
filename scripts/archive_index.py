import json
import re
import unicodedata
from collections import Counter
from pathlib import Path

WORD = re.compile(r"[0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+")


def fold(text):
    text = text.lower().replace("ł", "l")
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return " " + " ".join(re.findall(r"[a-z0-9]+", text)) + " "


class Archive:
    def __init__(self, root):
        root = Path(root)
        self.episodes = {row["id"]: row for row in json.loads((root / "data" / "episodes.json").read_text(encoding="utf-8"))}
        self.outlines = {o["id"]: o for o in json.loads((root / "outlines.json").read_text(encoding="utf-8"))}
        self.segments = {}
        for path in sorted((root / "data" / "transcripts").glob("*.json")):
            transcript = json.loads(path.read_text(encoding="utf-8"))
            self.segments[transcript["id"]] = [
                {**segment, "folded": fold(segment["text"])} for segment in transcript["segments"]
            ]

    def capitalized_share(self, word):
        if not hasattr(self, "_capitalized"):
            self._capitalized, self._total = Counter(), Counter()
            for segments in self.segments.values():
                for segment in segments:
                    for token in WORD.findall(segment["text"]):
                        key = fold(token).strip()
                        self._total[key] += 1
                        if token[0].isupper():
                            self._capitalized[key] += 1
        key = fold(word).strip()
        return self._capitalized[key] / self._total[key] if self._total[key] else 0.0

    def ref(self, video_id):
        row = self.episodes[video_id]
        ref = {"videoId": video_id, "title": row["title"]}
        if row.get("number") is not None:
            ref["number"] = row["number"]
        if row.get("date"):
            ref["date"] = row["date"]
        return ref

    def date(self, video_id):
        return self.episodes[video_id].get("date") or "0000-00-00"

    def phrase_hits(self, phrase):
        needle = fold(phrase)
        if len(needle.strip()) < 3:
            return {}
        hits = {}
        for video_id, segments in self.segments.items():
            matches = [segment for segment in segments if needle in segment["folded"]]
            if matches:
                hits[video_id] = matches
        return hits

    def snippet(self, video_id, seconds, before=2, after=4):
        segments = self.segments.get(video_id, [])
        index = next((i for i, segment in enumerate(segments) if segment["start_seconds"] >= (seconds or 0)), 0)
        window = segments[max(index - before, 0): index + after]
        return " ".join(segment["text"] for segment in window)

    def topic_at(self, video_id, seconds):
        topics = self.outlines.get(video_id, {}).get("topics", [])
        current = None
        for topic in topics:
            if seconds is not None and topic["start_seconds"] <= seconds:
                current = topic
        return current or (topics[0] if topics else None)
