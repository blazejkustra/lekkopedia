import json
import re
import unicodedata
from bisect import bisect_right
from collections import Counter
from functools import cache
from pathlib import Path

WORD = re.compile(r"[0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+")


def fold(text):
    text = text.lower().replace("ł", "l")
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return " " + " ".join(re.findall(r"[a-z0-9]+", text)) + " "


def inflected_word(word):
    if len(word) < 4 or word.isdigit():
        return re.escape(word)
    stem = word[:-1] if len(word) <= 6 else word[:-2]
    return re.escape(stem) + r"[a-z]{0,4}"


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

    @cache
    def joined_text(self, video_id):
        parts = [segment["folded"].strip() for segment in self.segments[video_id]]
        offsets, position = [], 1
        for part in parts:
            offsets.append(position)
            position += len(part) + 1
        return " " + " ".join(parts) + " ", offsets

    def segment_at(self, video_id, position):
        _, offsets = self.joined_text(video_id)
        return self.segments[video_id][max(bisect_right(offsets, position) - 1, 0)]

    def in_window(self, video_id, position, last_seconds):
        if not last_seconds:
            return True
        cutoff = self.segments[video_id][-1]["end_seconds"] - last_seconds
        return self.segment_at(video_id, position)["start_seconds"] >= cutoff

    @staticmethod
    def merge_repeats(spans):
        merged = []
        for start, end in spans:
            if merged and start - merged[-1][1] <= 1:
                merged[-1] = (merged[-1][0], end)
            else:
                merged.append((start, end))
        return merged

    def pattern_spans(self, pattern, last_seconds=None):
        regex = re.compile(pattern)
        spans = {}
        for video_id, segments in self.segments.items():
            if not segments:
                continue
            text, _ = self.joined_text(video_id)
            found = self.merge_repeats([m.span() for m in regex.finditer(text) if self.in_window(video_id, m.start(), last_seconds)])
            if found:
                spans[video_id] = found
        return spans

    def pattern_hits(self, pattern, last_seconds=None):
        return {
            video_id: [self.segment_at(video_id, start) for start, _ in found]
            for video_id, found in self.pattern_spans(pattern, last_seconds).items()
        }

    def inflected_hits(self, phrase):
        words = fold(phrase).split()
        if not words or len(" ".join(words)) < 3:
            return {}
        return self.pattern_hits(r"(?<![a-z0-9])" + " ".join(inflected_word(word) for word in words) + r"(?![a-z0-9])")

    def phrase_hits(self, phrase):
        needle = fold(phrase).strip()
        if len(needle) < 3:
            return {}
        return self.pattern_hits(rf"(?<![a-z0-9]){re.escape(needle)}(?![a-z0-9])")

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
