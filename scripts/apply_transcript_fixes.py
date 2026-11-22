import json
import sys
from pathlib import Path

from transcript_fixes import load_fixer

OUTLINE_TEXT_FIELDS = ("summary",)
OUTLINE_LIST_FIELDS = ("running_jokes", "people_mentioned")


def fix_transcript(fixer, path):
    transcript = json.loads(path.read_text(encoding="utf-8"))
    changed = 0
    for segment in transcript["segments"]:
        fixed = fixer.fix(segment["text"])
        if fixed != segment["text"]:
            segment["text"] = fixed
            changed += 1
    if changed:
        path.write_text(json.dumps(transcript, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return changed


def fix_outline(fixer, outline):
    before = json.dumps(outline, ensure_ascii=False)
    for field in OUTLINE_TEXT_FIELDS:
        outline[field] = fixer.fix(outline[field])
    for field in OUTLINE_LIST_FIELDS:
        outline[field] = [fixer.fix(value) for value in outline[field]]
    for topic in outline["topics"]:
        topic["title"] = fixer.fix(topic["title"])
        topic["summary_1_sentence"] = fixer.fix(topic.get("summary_1_sentence", ""))
        topic["tags"] = [fixer.fix(tag) for tag in topic.get("tags", [])]
    for quote in outline["quotes"]:
        quote["text"] = fixer.fix(quote["text"])
    return json.dumps(outline, ensure_ascii=False) != before


def main():
    root = Path(sys.argv[1])
    fixer = load_fixer(root)
    segments = sum(fix_transcript(fixer, path) for path in sorted((root / "data" / "transcripts").glob("*.json")))
    transcript_hits = sum(fixer.applied.values())
    outlines_changed = 0
    for path in sorted((root / "outlines").glob("*.json")):
        outline = json.loads(path.read_text(encoding="utf-8"))
        if fix_outline(fixer, outline):
            path.write_text(json.dumps(outline, ensure_ascii=False, indent=1), encoding="utf-8")
            outlines_changed += 1
    merged = sorted((json.loads(p.read_text(encoding="utf-8")) for p in (root / "outlines").glob("*.json")), key=lambda o: (o["date"], o["id"]))
    (root / "outlines.json").write_text(json.dumps(merged, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"segments changed: {segments}, replacements in transcripts: {transcript_hits}, outlines changed: {outlines_changed}")
    for rule, count in fixer.applied.most_common(25):
        print(f"{count:5}  {rule}")


if __name__ == "__main__":
    main()
