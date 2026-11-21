# Lekko Stronniczy: archiwum

Fan archive of the Lekko Stronniczy YouTube channel: episode outlines and full transcripts, searchable.

## Data

- `subs/`: raw YouTube auto-subtitles (`.json3`, not committed).
- `data/transcripts/<id>.json`: normalized transcripts, `{ id, source, segments: [{ start_seconds, end_seconds, text }] }`.
- `data/episodes.json`: metadata for every video in `all_videos.txt`.
- `outlines/<id>.json`: generated outlines.

Rebuild `data/` after downloading more subtitles:

```
python3 -I scripts/build_data.py
```

## App (`app/`)

Vite + React frontend on Convex.

```
cd app
npm install
npx convex dev          # first terminal: syncs functions to the dev deployment
npm run dev             # second terminal: http://localhost:5173
```

Import into Convex (idempotent, skips unchanged transcripts):

```
npm run import                     # every episode with subtitles or an outline
npm run import -- <videoId> ...    # selected episodes
npm run import -- --force          # rewrite all transcript segments
```

The importer needs `IMPORT_SECRET` in `app/.env.local` and the same value on the deployment (`npx convex env set IMPORT_SECRET <value>`).
