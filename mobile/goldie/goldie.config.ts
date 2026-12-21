const ATKINSON = "../node_modules/@expo-google-fonts/atkinson-hyperlegible-next";

export default {
  appRoot: new URL("..", import.meta.url).pathname,
  appPath: "out/capture-app/Lekkopedia.app",
  bundleId: "com.blazejkustra.lekkopedia",
  flowsDir: "flows",

  devices: ["iphone-6.9"],
  locales: ["pl"],
  appearance: "light",

  frame: { variant: { "iphone-6.9": "17-pro-silver" } },

  theme: {
    background: "#f2dc1b",
    headlineColor: "#000000",
    subheadColor: "#2b2b2b",
    fontFiles: [
      {
        family: "Atkinson Hyperlegible Next",
        files: {
          400: `${ATKINSON}/400Regular/AtkinsonHyperlegibleNext_400Regular.ttf`,
          700: `${ATKINSON}/800ExtraBold/AtkinsonHyperlegibleNext_800ExtraBold.ttf`,
        },
      },
    ],
    fontFamily: "Atkinson Hyperlegible Next",
    layout: "classic",
    copyHeightRatio: 0.22,
    deviceWidthRatio: 0.84,
  },

  store: {
    name: "Lekkopedia: fanowskie archiwum",
    subtitle: { pl: "Wszystko o Lekko Stronniczym" },
    developer: "Błażej Kustra",
    category: "Rozrywka",
    rating: 5,
    ratingCount: "",
    ageRating: "12+",
    price: "Pobierz",
    description: {
      pl: "Nieoficjalne archiwum fanowskie kanału Lekko Stronniczy, zrobione za zgodą kanału. Każdy odcinek z transkrypcją i streszczeniem, wyszukiwarka po wszystkich transkrypcjach, powracające żarty, quiz i Skarbiec z memami od widzów.",
    },
  },

  scenes: [
    {
      kind: "screenshot",
      id: "home",
      flow: "store-01-home",
      headline: { pl: "Całe LS w kieszeni" },
      subhead: { pl: "Każdy odcinek z transkrypcją i streszczeniem." },
    },
    {
      kind: "screenshot",
      id: "search",
      flow: "store-02-search",
      headline: { pl: "Znajdziesz każde słowo" },
      subhead: { pl: "Szukaj w transkrypcjach i skacz do minuty w filmie." },
    },
    {
      kind: "screenshot",
      id: "episode",
      flow: "store-03-episode",
      headline: { pl: "Odcinek w pigułce" },
      subhead: { pl: "Tematy, cytaty i pełna transkrypcja obok filmu." },
    },
    {
      kind: "screenshot",
      id: "lore",
      flow: "store-04-lore",
      headline: { pl: "Żarty, które wracają" },
      subhead: { pl: "Powiedzonka i tematy z każdym wystąpieniem." },
    },
    {
      kind: "screenshot",
      id: "higher-lower",
      flow: "store-05-higher-lower",
      headline: { pl: "Wyżej czy niżej?" },
      subhead: { pl: "Zgadnij, który odcinek ma więcej wyświetleń." },
    },
    {
      kind: "screenshot",
      id: "quiz",
      flow: "store-06-quiz",
      headline: { pl: "Jesteś prawdziwym fanem?" },
      subhead: { pl: "Dziesięć pytań o hasła, cytaty i odcinki." },
    },
    {
      kind: "screenshot",
      id: "history",
      flow: "store-07-history",
      headline: { pl: "Historia kanału" },
      subhead: { pl: "Od pierwszego odcinka w 2011 do dziś." },
    },
    {
      kind: "preview",
      id: "preview",
      segments: [
        { id: "search", flow: "store-preview-01-search" },
        { id: "moment", flow: "store-preview-02-moment" },
        { id: "topics", flow: "store-preview-03-topics", holdSeconds: 1 },
      ],
    },
  ],
};
