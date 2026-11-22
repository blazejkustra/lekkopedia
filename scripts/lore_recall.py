import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

from archive_index import Archive, fold

MIN_EPISODES = 6
MIN_PHRASE_LIFT = 2.5
MIN_NAME_LIFT = 1.3
TOP_NAMES = 260
TOP_PHRASES = 140
WINDOW_YEARS = 2
MIN_CAPITALIZED_SHARE = 0.8
RECENT_SINCE = "2023-11-20"
STOPWORDS = set(fold(" ".join("""
a aby ale albo bo by być był była było co coś czy dla do go i ich im ja jak jako je jego jej jest już ku lub ma mam mi mnie my na nad nam nas nie niż no o od on ona one oni po pod przez przy sie się są ta tak tam te ten to tu ty tym u w we wy z za ze że żeby jakby jeszcze tylko też sobie bardzo może można wiesz wiem znaczy właśnie teraz tutaj tego temu tej tych który która które jakie jaki jaka coś ktoś kiedy gdzie dobra dobrze okej ok yyy eee no nie tak
""".split())).split())
WORD = re.compile(r"[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+")


def is_content(token):
    return len(token) >= 3 and token not in STOPWORDS


def stem(word):
    return word[:6] if len(word) > 6 else word


def ngrams(tokens):
    for size in (3,):
        for index in range(len(tokens) - size + 1):
            gram = tokens[index:index + size]
            if is_content(gram[0]) and is_content(gram[-1]):
                yield " ".join(gram)


def episode_features(segments):
    grams, capitalized, lowercase = set(), Counter(), Counter()
    for segment in segments:
        words = WORD.findall(segment["text"])
        for word in words[1:]:
            key = stem(fold(word).strip())
            if len(key) >= 5 and key not in STOPWORDS:
                (capitalized if word[0].isupper() else lowercase)[key] += 1
        grams.update(ngrams(segment["folded"].split()))
    return grams, capitalized, lowercase


def year_counts(episode_ids, archive):
    return Counter(int(archive.date(video_id)[:4]) for video_id in episode_ids)


def lift(years, archive_years):
    total, archive_total = sum(years.values()), sum(archive_years.values())
    best = 0.0
    for start in archive_years:
        window = range(start, start + WINDOW_YEARS)
        share = sum(years[y] for y in window) / total
        expected = sum(archive_years[y] for y in window) / archive_total
        best = max(best, share / expected if expected else 0)
    return best


def covered_terms(root):
    lore = json.loads((root / "data" / "lore.json").read_text(encoding="utf-8"))["entries"]
    people = json.loads((root / "data" / "people.json").read_text(encoding="utf-8"))
    names = [name for entry in lore for name in [entry["name"], *entry["aliases"]]]
    names += [name for person in people for name in [person["name"], *person["aliases"]]]
    return [fold(name).strip() for name in names if len(fold(name).strip()) >= 4]


def is_covered(term, covered):
    return any(term in name or name in term for name in covered)


def collect(archive):
    episodes_by_term = defaultdict(set)
    capitalized, lowercase = Counter(), Counter()
    for video_id, segments in archive.segments.items():
        grams, caps, lows = episode_features(segments)
        for gram in grams:
            episodes_by_term[gram].add(video_id)
        for word in caps:
            episodes_by_term[word].add(video_id)
        capitalized.update(caps)
        lowercase.update(lows)
    proper = {w for w in capitalized if capitalized[w] / (capitalized[w] + lowercase[w]) >= MIN_CAPITALIZED_SHARE}
    return {t: ids for t, ids in episodes_by_term.items() if len(ids) >= MIN_EPISODES and (" " in t or t in proper)}


def example(archive, video_id, term):
    needle = f" {term} " if " " in term else f" {term}"
    for segment in archive.segments[video_id]:
        if needle in segment["folded"]:
            return f"{archive.date(video_id)}: {segment['text'][:220]}"
    return ""


def ranked(rows):
    return sorted(rows, key=lambda row: -(row["episodes"] + 2 * row["recent"]) * min(row["lift"], 6))


def main():
    root = Path(sys.argv[1])
    archive = Archive(root)
    archive_years = year_counts(archive.segments.keys(), archive)
    covered = covered_terms(root)
    names, phrases = [], []
    for term, ids in collect(archive).items():
        is_phrase = " " in term
        years = year_counts(ids, archive)
        term_lift = lift(years, archive_years)
        if term_lift < (MIN_PHRASE_LIFT if is_phrase else MIN_NAME_LIFT) or is_covered(term, covered):
            continue
        recent = sum(1 for video_id in ids if archive.date(video_id) >= RECENT_SINCE)
        row = {"term": term, "kind": "phrase" if is_phrase else "name", "episodes": len(ids), "recent": recent, "lift": round(term_lift, 1), "ids": sorted(ids, key=archive.date)}
        (phrases if is_phrase else names).append(row)
    kept = ranked(names)[:TOP_NAMES] + ranked(phrases)[:TOP_PHRASES]
    for row in kept:
        picks = [row["ids"][0], row["ids"][len(row["ids"]) // 2], row["ids"][-1]]
        row["examples"] = [example(archive, video_id, row["term"]) for video_id in picks]
        del row["ids"]
    out = root / "meta" / "lore" / "recall_candidates.json"
    out.write_text(json.dumps(kept, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(names)} names and {len(phrases)} phrases uncovered, kept {len(kept)}")


if __name__ == "__main__":
    main()
