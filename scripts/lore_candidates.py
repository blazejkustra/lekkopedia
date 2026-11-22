import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from fastembed import TextEmbedding
from scipy.cluster.hierarchy import fcluster, linkage

MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
MIN_EPISODES = 2


def load_items(outlines, field, text_of):
    items = []
    for outline in outlines:
        for entry in outline[field]:
            items.append({"videoId": outline["id"], "date": outline["date"], **text_of(entry)})
    return items


def embed(texts):
    vectors = np.array(list(TextEmbedding(MODEL).embed(texts)), dtype=np.float32)
    return vectors / np.linalg.norm(vectors, axis=1, keepdims=True)


def cluster_labels(vectors, threshold):
    tree = linkage(vectors, method="average", metric="cosine")
    return fcluster(tree, t=1 - threshold, criterion="distance")


def group_by_label(items, labels):
    groups = defaultdict(list)
    for item, label in zip(items, labels):
        groups[label].append(item)
    return groups.values()


def to_candidate(members):
    members = sorted(members, key=lambda item: item["date"])
    return {"episodeCount": len({item["videoId"] for item in members}), "items": members}


def candidates_for(items, threshold):
    unique_texts = sorted({item["text"] for item in items})
    labels_by_text = dict(zip(unique_texts, cluster_labels(embed(unique_texts), threshold)))
    labels = [labels_by_text[item["text"]] for item in items]
    candidates = [to_candidate(members) for members in group_by_label(items, labels)]
    candidates = [c for c in candidates if c["episodeCount"] >= MIN_EPISODES]
    return sorted(candidates, key=lambda c: -c["episodeCount"])


def write(path, candidates):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(candidates, ensure_ascii=False, indent=1), encoding="utf-8")


def topic_text(topic):
    return {"text": topic["title"].strip(), "startSeconds": topic["start_seconds"], "summary": topic.get("summary_1_sentence", "")}


def main():
    root = Path(sys.argv[1])
    mode = sys.argv[2]
    threshold = float(sys.argv[3])
    outlines = json.loads((root / "outlines.json").read_text(encoding="utf-8"))
    if mode == "topics":
        items = load_items(outlines, "topics", topic_text)
    else:
        items = load_items(outlines, "running_jokes", lambda text: {"text": text.strip()})
    candidates = candidates_for(items, threshold)
    write(root / "meta" / "lore" / f"{mode}_candidates.json", candidates)
    grouped = sum(len(c["items"]) for c in candidates)
    print(f"{len(items)} {mode}, {len(candidates)} candidate groups, {grouped} grouped items")


if __name__ == "__main__":
    main()
