import csv
import re
from collections import Counter
from pathlib import Path

FIXES_PATH = Path("data") / "transcript_fixes.tsv"
MAX_PASSES = 3


def case_insensitive_first(word):
    first = word[0]
    if first.lower() == first.upper():
        return re.escape(word)
    return f"[{re.escape(first.lower())}{re.escape(first.upper())}]{re.escape(word[1:])}"


class TranscriptFixer:
    def __init__(self, rows):
        ordered = sorted(rows, key=lambda row: -len(row["wrong"]))
        self.right_by_key = {row["wrong"].lower(): row["right"] for row in ordered}
        alternatives = "|".join(case_insensitive_first(row["wrong"]) for row in ordered)
        self.pattern = re.compile(rf"(?<!\w)({alternatives})(?!\w)") if ordered else None
        self.applied = Counter()

    def replacement(self, match):
        found = match.group(1)
        right = self.right_by_key[found.lower()]
        self.applied[f"{found} -> {right}"] += 1
        return right[0].upper() + right[1:] if found[0].isupper() else right

    def fix(self, text):
        if not self.pattern or not text:
            return text
        for _ in range(MAX_PASSES):
            fixed = self.pattern.sub(self.replacement, text)
            if fixed == text:
                break
            text = fixed
        return text


def load_fixer(root):
    with (Path(root) / FIXES_PATH).open(encoding="utf-8") as handle:
        rows = [row for row in csv.DictReader(handle, delimiter="\t") if row["wrong"].strip() and row["right"].strip()]
    return TranscriptFixer(rows)
