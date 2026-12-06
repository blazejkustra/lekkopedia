[Polski](README.md) · **English**

# Lekkopedia

A fan-made, searchable archive of the Lekko Stronniczy YouTube channel: every episode with its transcript, outline and the lore that grew around it. Live at https://lekkopedia.blazejkustra.com.

On the site you can:

- search every transcript and jump to the exact moment in the video
- read an outline of each episode, with topics, quotes and the people mentioned
- browse running jokes and repeated topics, ranked by how often they come up
- look up public figures and the channel's history on a timeline
- share memes and fan art in the vault
- play a fan quiz, higher or lower on view counts, a random moment, or count how many times a phrase was said

## Run it locally

The frontend can run against the live data with no account or secrets (Node 22.18+):

```
cd app
npm install
VITE_CONVEX_URL=https://fast-meadowlark-34.convex.cloud npm run dev   # http://localhost:5173
```

For your own backend, the data pipeline and deploys, see [docs/development.md](docs/development.md).

## Contributing

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

The code is released under the [MIT License](LICENSE).

The content of the Lekko Stronniczy channel (transcripts, outlines, quotes, thumbnails and stickers in `data/`, `outlines/`, `meta/` and `app/public/`) belongs to its creators and is not covered by the MIT License. The hosts approved its use in Lekkopedia on air in [Poznajcie LEKKOPEDIĘ](https://www.youtube.com/watch?v=Zk9DEsRKZKE&t=132s).
