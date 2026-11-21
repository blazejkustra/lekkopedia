import json
import sys
from pathlib import Path

TEMPLATE = """<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lekko Stronniczy: konspekty</title>
<style>
  :root { --fg: #1a1a1a; --muted: #666; --line: #ddd; --bg: #fff; --link: #1a4fb4; --hit: #fff3a8; }
  @media (prefers-color-scheme: dark) {
    :root { --fg: #e8e8e8; --muted: #9a9a9a; --line: #333; --bg: #141414; --link: #8db4ff; --hit: #5a4d00; }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.5 system-ui, -apple-system, sans-serif; }
  main { max-width: 860px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 22px; margin: 8px 0 12px; }
  #q { width: 100%; font: inherit; padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); }
  #count { color: var(--muted); font-size: 14px; margin: 8px 0 16px; }
  article { border-top: 1px solid var(--line); padding: 14px 0; }
  article h2 { font-size: 18px; margin: 0; }
  .meta { color: var(--muted); font-size: 14px; }
  .summary { margin: 6px 0 8px; }
  ol { margin: 6px 0; padding-left: 20px; }
  li { margin: 4px 0; }
  a { color: var(--link); text-decoration: none; cursor: pointer; }
  a:hover { text-decoration: underline; }
  .tags { color: var(--muted); font-size: 13px; }
  .extra { font-size: 14px; margin-top: 6px; }
  .extra b { font-weight: 600; }
  mark { background: var(--hit); color: inherit; }
  details summary { cursor: pointer; color: var(--muted); font-size: 14px; }
</style>
</head>
<body>
<main>
<h1>Lekko Stronniczy: konspekty odcinków</h1>
<input id="q" type="search" placeholder="Szukaj w tytułach, wątkach, tagach, osobach, cytatach" autofocus>
<div id="count"></div>
<div id="list"></div>
</main>
<script>
const EPISODES = __DATA__;

function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function normalize(text) {
  return String(text).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/ł/g, "l");
}

function highlight(text, terms) {
  let html = escapeHtml(text);
  if (!terms.length) return html;
  const plain = normalize(html);
  const ranges = [];
  for (const term of terms) {
    let index = plain.indexOf(term);
    while (index !== -1) {
      ranges.push([index, index + term.length]);
      index = plain.indexOf(term, index + term.length);
    }
  }
  ranges.sort((a, b) => b[0] - a[0]);
  for (const [start, end] of ranges) {
    html = html.slice(0, start) + "<mark>" + html.slice(start, end) + "</mark>" + html.slice(end);
  }
  return html;
}

function timestamp(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return m + ":" + s;
}

function videoLink(id, seconds, label) {
  return `<a href="https://youtu.be/${id}?t=${seconds}" target="_blank" rel="noopener">${label}</a>`;
}

function searchText(episode) {
  const topicText = episode.topics.map(t => [t.title, t.summary_1_sentence, (t.tags || []).join(" ")].join(" "));
  const quoteText = episode.quotes.map(q => q.text);
  return normalize([episode.title, episode.summary, ...topicText, ...episode.people_mentioned,
    ...episode.running_jokes, ...quoteText].join(" "));
}

function topicMatches(topic, terms) {
  const text = normalize([topic.title, topic.summary_1_sentence, (topic.tags || []).join(" ")].join(" "));
  return terms.some(term => text.includes(term));
}

function renderTopic(episode, topic, terms) {
  const label = `${timestamp(topic.start_seconds)} ${highlight(topic.title, terms)}`;
  const tags = (topic.tags || []).length ? `<div class="tags">${highlight(topic.tags.join(", "), terms)}</div>` : "";
  const style = terms.length && topicMatches(topic, terms) ? ' style="font-weight:600"' : "";
  return `<li${style}>${videoLink(episode.id, topic.start_seconds, label)}: ${highlight(topic.summary_1_sentence || "", terms)}${tags}</li>`;
}

function renderExtras(episode, terms) {
  const rows = [];
  if (episode.people_mentioned.length) rows.push(`<div><b>Osoby:</b> ${highlight(episode.people_mentioned.join(", "), terms)}</div>`);
  if (episode.running_jokes.length) rows.push(`<div><b>Żarty:</b> ${highlight(episode.running_jokes.join("; "), terms)}</div>`);
  for (const quote of episode.quotes) {
    rows.push(`<div>${videoLink(episode.id, quote.start_seconds, timestamp(quote.start_seconds))} „${highlight(quote.text, terms)}”</div>`);
  }
  return `<div class="extra">${rows.join("")}</div>`;
}

function renderEpisode(episode, terms) {
  const minutes = Math.round(episode.duration / 60);
  return `<article>
    <h2>${videoLink(episode.id, 0, highlight(episode.title, terms))}</h2>
    <div class="meta">${episode.date} · ${minutes} min · ${episode.topics.length} wątków</div>
    <p class="summary">${highlight(episode.summary, terms)}</p>
    <ol>${episode.topics.map(t => renderTopic(episode, t, terms)).join("")}</ol>
    ${renderExtras(episode, terms)}
  </article>`;
}

const INDEX = EPISODES.map(episode => ({ episode, text: searchText(episode) }));

function update() {
  const terms = normalize(document.getElementById("q").value).split(/\\s+/).filter(Boolean);
  const hits = INDEX.filter(entry => terms.every(term => entry.text.includes(term)));
  document.getElementById("count").textContent = `${hits.length} z ${EPISODES.length} odcinków`;
  document.getElementById("list").innerHTML = hits.map(entry => renderEpisode(entry.episode, terms)).join("");
}

document.getElementById("q").addEventListener("input", update);
update();
</script>
</body>
</html>
"""


def main():
    outlines_path, out_path = Path(sys.argv[1]), Path(sys.argv[2])
    episodes = json.loads(outlines_path.read_text(encoding="utf-8"))
    data = json.dumps(episodes, ensure_ascii=False).replace("</", "<\\/")
    out_path.write_text(TEMPLATE.replace("__DATA__", data), encoding="utf-8")
    print(f"wrote {out_path} with {len(episodes)} episodes")


if __name__ == "__main__":
    main()
