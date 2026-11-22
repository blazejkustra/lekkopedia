import json
import re
import sys
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

from archive_index import fold

WORD = re.compile(r"[0-9A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+")
MIN_WRONG_COUNT = 2
MIN_KNOWN_COUNT = 3
MIN_LENGTH = 4
MIN_PROPER_SHARE = 0.9
ENDING_LENGTH = 2
COMMON_WORD_COUNT = 30
COMMON_LOWERCASE_SHARE = 0.8
EXAMPLES = 2


def key(word):
    return fold(word).strip()


def words(text):
    return WORD.findall(text)


def is_name_like(word):
    return word[0].isupper() or any(c.isdigit() for c in word)


def deletes(term, depth):
    found = {term}
    frontier = {term}
    for _ in range(depth):
        frontier = {w[:i] + w[i + 1:] for w in frontier for i in range(len(w))}
        found |= frontier
    return found


def max_edits(term):
    return 1 if len(term) <= 6 else 2


def distance(a, b):
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        previous = current
    return previous[-1]


def known_vocabulary(root):
    texts = []
    for outline in json.loads((root / "outlines.json").read_text(encoding="utf-8")):
        texts += [outline["title"], outline["summary"], *outline["running_jokes"], *outline["people_mentioned"]]
        texts += [f"{t['title']} {t.get('summary_1_sentence', '')} {' '.join(t.get('tags', []))}" for t in outline["topics"]]
    for entry in json.loads((root / "data" / "lore.json").read_text(encoding="utf-8"))["entries"]:
        texts += [entry["name"], *entry["aliases"], entry["description"]]
    for person in json.loads((root / "data" / "people.json").read_text(encoding="utf-8")):
        texts += [person["name"], *person["aliases"]]
    all_words, proper = Counter(), Counter()
    spelling = defaultdict(Counter)
    for text in texts:
        for word in words(text):
            all_words[key(word)] += 1
            if is_name_like(word):
                proper[key(word)] += 1
                spelling[key(word)][word] += 1
    return all_words, proper, spelling


def transcript_vocabulary(root):
    counts, forms, examples = Counter(), defaultdict(Counter), defaultdict(list)
    for path in sorted((root / "data" / "transcripts").glob("*.json")):
        transcript = json.loads(path.read_text(encoding="utf-8"))
        for segment in transcript["segments"]:
            for word in words(segment["text"]):
                folded = key(word)
                counts[folded] += 1
                forms[folded][word] += 1
                if len(examples[folded]) < EXAMPLES:
                    examples[folded].append(f"{transcript['id']}@{int(segment['start_seconds'])}: {segment['text'][:200]}")
    return counts, forms, examples


def common_prefix(a, b):
    length = 0
    while length < min(len(a), len(b)) and a[length] == b[length]:
        length += 1
    return length


def differs_only_in_ending(wrong, right):
    return common_prefix(wrong, right) >= min(len(wrong), len(right)) - ENDING_LENGTH


def is_common_word(folded, count, forms):
    lowercase = sum(n for form, n in forms.items() if form.islower())
    return count >= COMMON_WORD_COUNT and lowercase >= COMMON_LOWERCASE_SHARE * count and not any(c.isdigit() for c in folded)


def main():
    root = Path(sys.argv[1])
    all_known, proper, spelling = known_vocabulary(root)
    counts, forms, examples = transcript_vocabulary(root)
    index = defaultdict(set)
    for term, count in proper.items():
        if count >= MIN_KNOWN_COUNT and len(term) >= MIN_LENGTH and count >= MIN_PROPER_SHARE * all_known[term]:
            for variant in deletes(term, max_edits(term)):
                index[variant].add(term)
    rows = []
    for wrong, count in counts.items():
        if count < MIN_WRONG_COUNT or len(wrong) < MIN_LENGTH or wrong in all_known or wrong.isdigit():
            continue
        if is_common_word(wrong, count, forms[wrong]):
            continue
        if not any(is_name_like(form) for form in forms[wrong]):
            continue
        targets = {t for variant in deletes(wrong, max_edits(wrong)) for t in index.get(variant, ())}
        targets = [
            t for t in targets
            if t != wrong and distance(wrong, t) <= max_edits(t) and counts.get(t, 0) >= count and not differs_only_in_ending(wrong, t)
        ]
        for target in targets:
            rows.append({
                "wrong": forms[wrong].most_common(1)[0][0],
                "wrongForms": dict(forms[wrong].most_common(4)),
                "right": spelling[target].most_common(1)[0][0],
                "wrongCount": count,
                "rightCount": counts.get(target, 0),
                "examples": examples[wrong],
            })
    rows.sort(key=lambda row: -row["wrongCount"])
    out = root / "meta" / "fixes" / "candidates.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(rows)} candidate corrections")


if __name__ == "__main__":
    main()
