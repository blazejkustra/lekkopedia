**Polski** · [English](README.en.md)

# Lekkopedia

Fanowskie archiwum kanału Lekko Stronniczy z YouTube'a: każdy odcinek z transkrypcją i streszczeniem, do tego powracające żarty i tematy. Strona działa pod adresem https://lekkopedia.blazejkustra.com.

Na stronie możesz:

- przeszukać wszystkie transkrypcje i przeskoczyć do konkretnego momentu w filmie
- przeczytać streszczenie każdego odcinka z tematami, cytatami i wspomnianymi osobami
- przejrzeć powracające żarty i tematy w rankingu tego, jak często wracają
- sprawdzić osoby publiczne i historię kanału na osi czasu
- wrzucić mema albo fan-art do Skarbca
- zagrać w quiz dla fanów i w „Wyżej czy niżej” na wyświetleniach, wylosować przypadkowy moment albo policzyć, ile razy padła dana fraza

## Jak uruchomić lokalnie

Frontend można odpalić na danych z produkcji, bez konta i bez kluczy (Node 22.18+):

```
cd app
npm install
VITE_CONVEX_URL=https://fast-meadowlark-34.convex.cloud npm run dev   # http://localhost:5173
```

Własny backend, przetwarzanie danych i wdrożenia opisuje [docs/development.md](docs/development.md) (po angielsku).

## Współtworzenie

Pull requesty są mile widziane. Zacznij od [CONTRIBUTING.md](CONTRIBUTING.md) (po angielsku).

## Licencja

Kod jest udostępniony na [licencji MIT](LICENSE).

Treści kanału Lekko Stronniczy (transkrypcje, streszczenia, cytaty, miniatury i naklejki w `data/`, `outlines/`, `meta/` i `app/public/`) należą do ich twórców i licencja MIT ich nie obejmuje. Prowadzący zgodzili się na ich użycie w Lekkopedii w odcinku [Poznajcie LEKKOPEDIĘ](https://www.youtube.com/watch?v=Zk9DEsRKZKE&t=132s).
