import json
import sys
from pathlib import Path

from archive_index import Archive, fold

MIN_SINGLE_WORD_ALIAS = 6
MIN_PROPER_SHARE = 0.8
GENERIC_FACTOR = 3
GENERIC_SLACK = 20
EVIDENCE_OCCURRENCES = 4


def outline_episodes(entry, candidates):
    texts = {}
    for group_id in entry["groups"]:
        for item in candidates[group_id]["items"]:
            texts.setdefault(item["videoId"], item["text"])
    return texts


def outline_texts(outline):
    topics = [f"{topic['title']}: {topic.get('summary_1_sentence', '')}" for topic in outline["topics"]]
    return [*outline["running_jokes"], *topics, outline["summary"]]


def is_searchable(archive, alias):
    words = alias.split()
    if len(words) > 1:
        return True
    return len(alias) >= MIN_SINGLE_WORD_ALIAS and archive.capitalized_share(alias) >= MIN_PROPER_SHARE


def searchable_aliases(archive, entry):
    return [alias for alias in dict.fromkeys([entry["name"], *entry["aliases"]]) if is_searchable(archive, alias)]


def seed_outline_episodes(archive, entry):
    needles = [fold(alias) for alias in searchable_aliases(archive, entry)]
    texts = {}
    for video_id, outline in archive.outlines.items():
        match = next((text for text in outline_texts(outline) if any(needle in fold(text) for needle in needles)), None)
        if match:
            texts[video_id] = match[:300]
    return texts


def entry_terms(entry):
    return {fold(term).strip() for term in [entry["name"], *entry["aliases"]] if len(fold(term).strip()) >= 4}


def new_seeds(seeds, entries):
    known = set().union(*(entry_terms(entry) for entry in entries))
    fresh = []
    for seed in seeds:
        if fold(seed["name"]).strip() not in known and not entry_terms(seed) & known:
            fresh.append(seed)
            known |= entry_terms(seed)
    return fresh


def is_specific(hits, outline_count):
    return len(hits) <= max(outline_count * GENERIC_FACTOR, outline_count + GENERIC_SLACK)


def alias_hits(archive, alias, outline_count):
    inflected = archive.inflected_hits(alias)
    return inflected if is_specific(inflected, outline_count) else archive.phrase_hits(alias)


def topic_seconds(archive, video_id, aliases):
    needles = [fold(alias) for alias in aliases]
    for topic in archive.outlines.get(video_id, {}).get("topics", []):
        text = fold(f"{topic['title']} {topic.get('summary_1_sentence', '')}")
        if any(needle in text for needle in needles):
            return topic["start_seconds"]
    return None


def build_occurrences(archive, entry, candidates, confirmed):
    from_outlines = outline_episodes(entry, candidates) if "groups" in entry else seed_outline_episodes(archive, entry)
    aliases = searchable_aliases(archive, entry)
    hits_by_alias = {alias: alias_hits(archive, alias, len(from_outlines)) for alias in aliases}
    occurrences = {}
    mentions = 0
    for alias, hits in hits_by_alias.items():
        expand = entry.get("trust", False) or is_specific(hits, len(from_outlines))
        for video_id, segments in hits.items():
            if video_id not in from_outlines and video_id not in confirmed and not expand:
                continue
            mentions += len(segments)
            first = segments[0]
            current = occurrences.get(video_id)
            earlier_mentions = current["mentions"] if current else 0
            if current is None or (current["startSeconds"] or 0) > first["start_seconds"]:
                occurrences[video_id] = {"videoId": video_id, "startSeconds": round(first["start_seconds"]), "text": first["text"][:400], "source": "transcript"}
            occurrences[video_id]["mentions"] = earlier_mentions + len(segments)
    for video_id, text in from_outlines.items():
        if video_id in occurrences:
            occurrences[video_id].update({"text": text, "source": "outline"})
        else:
            seconds = topic_seconds(archive, video_id, aliases)
            occurrences[video_id] = {"videoId": video_id, "startSeconds": seconds, "text": text, "source": "outline", "mentions": 1}
            mentions += 1
    ordered = sorted(occurrences.values(), key=lambda o: (archive.date(o["videoId"]), o["videoId"]))
    return ordered, max(mentions, len(ordered))


def topic_occurrences(entry, candidates):
    first_by_episode = {}
    for group_id in entry["groups"]:
        for item in candidates[group_id]["items"]:
            current = first_by_episode.get(item["videoId"])
            if current is None or current["startSeconds"] > item["startSeconds"]:
                first_by_episode[item["videoId"]] = {"videoId": item["videoId"], "startSeconds": item["startSeconds"], "text": item["text"], "source": "outline"}
    count = sum(len(candidates[group_id]["items"]) for group_id in entry["groups"])
    return list(first_by_episode.values()), count


def evidence_picks(occurrences):
    outline_notes = [o for o in occurrences if o.get("source") == "outline"]
    picks = [occurrences[0], *outline_notes[:2], occurrences[-1]]
    unique = list({id(o): o for o in picks}.values())
    return unique[:EVIDENCE_OCCURRENCES]


def evidence(archive, occurrences):
    lines = []
    for occurrence in evidence_picks(occurrences):
        video_id = occurrence["videoId"]
        topic = archive.topic_at(video_id, occurrence["startSeconds"])
        lines.append({
            "episode": archive.ref(video_id),
            "startSeconds": occurrence["startSeconds"],
            "outlineNote": occurrence["text"],
            "topic": f"{topic['title']}: {topic.get('summary_1_sentence', '')}" if topic else "",
            "transcript": archive.snippet(video_id, occurrence["startSeconds"])[:700],
        })
    return lines


def confirmed_videos(verdicts, entry):
    return {video_id for video_id, ok in verdicts.get(f"joke:{entry['name']}", {}).items() if ok}


def occurrences_for(archive, entry, candidates, mode, verdicts):
    if mode == "topics":
        occurrences, count = topic_occurrences(entry, candidates)
        return sorted(occurrences, key=lambda o: (archive.date(o["videoId"]), o["videoId"])), count
    return build_occurrences(archive, entry, candidates, confirmed_videos(verdicts, entry))


def main():
    root = Path(sys.argv[1])
    mode = sys.argv[2]
    lore_dir = root / "meta" / "lore"
    archive = Archive(root)
    candidates = json.loads((lore_dir / f"{mode}_candidates.json").read_text(encoding="utf-8"))
    entries = json.loads((lore_dir / f"{mode}_entries.json").read_text(encoding="utf-8"))
    if mode == "jokes":
        seeds = json.loads((lore_dir / "seed_entries.json").read_text(encoding="utf-8"))
        seeds += json.loads((lore_dir / "recall_seeds.json").read_text(encoding="utf-8"))
        entries += new_seeds(seeds, entries)
    verdicts_path = lore_dir / "verified.json"
    verdicts = json.loads(verdicts_path.read_text(encoding="utf-8")) if verdicts_path.exists() else {}
    built = []
    for entry in entries:
        occurrences, count = occurrences_for(archive, entry, candidates, mode, verdicts)
        if not occurrences:
            continue
        built.append({
            "name": entry["name"],
            "aliases": entry["aliases"],
            "kind": "topic" if mode == "topics" else "joke",
            "seed": "groups" not in entry,
            "count": count,
            "occurrences": occurrences,
            "evidence": evidence(archive, occurrences),
        })
    built.sort(key=lambda entry: -len(entry["occurrences"]))
    (lore_dir / f"{mode}_built.json").write_text(json.dumps(built, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(built)} entries, {sum(len(e['occurrences']) for e in built)} occurrences")


if __name__ == "__main__":
    main()
