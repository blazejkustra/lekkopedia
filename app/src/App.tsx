import { useEffect } from "react";
import { Layout } from "./components/Layout.tsx";
import { useRoute, type Route } from "./lib/router.tsx";
import { Episode } from "./pages/Episode.tsx";
import { Faq } from "./pages/Faq.tsx";
import { Feedback } from "./pages/Feedback.tsx";
import { HigherLower } from "./pages/HigherLower.tsx";
import { Home } from "./pages/Home.tsx";
import { LoreEntryPage, LoreIndex, Ranking } from "./pages/Lore.tsx";
import { NotFound } from "./pages/NotFound.tsx";
import { PeopleIndex, PersonPage } from "./pages/People.tsx";
import { PhraseCounter } from "./pages/PhraseCounter.tsx";
import { Quiz } from "./pages/Quiz.tsx";
import { RandomMoment } from "./pages/RandomMoment.tsx";
import { Search } from "./pages/Search.tsx";
import { Soundboard } from "./pages/Soundboard.tsx";
import { Timeline } from "./pages/Timeline.tsx";
import { Vault } from "./pages/Vault.tsx";
import { VaultModeration } from "./pages/VaultModeration.tsx";

const TITLES: Partial<Record<Route["name"], string>> = {
  search: "Szukaj",
  lore: "Lekkopedia",
  ranking: "Ranking",
  timeline: "Historia kanału",
  people: "Ludzie",
  higherLower: "Wyżej czy niżej",
  random: "Losuj moment",
  quiz: "Quiz dla fanów",
  counter: "Ile razy padło",
  soundboard: "Soundboard",
  vault: "Skarbiec",
  vaultModeration: "Moderacja skarbca",
  faq: "FAQ",
  feedback: "Zgłoś uwagę",
  notFound: "Chłopa nie ma",
};

function pageKey(route: Route) {
  if (route.name === "episode") {
    return `episode-${route.videoId}`;
  }
  if (route.name === "loreEntry" || route.name === "person") {
    return `${route.name}-${route.slug}`;
  }
  return route.name;
}

function useDocumentTitle(route: Route) {
  useEffect(() => {
    const title = TITLES[route.name];
    document.title = title ? `${title} · Lekkopedia` : "Lekkopedia: archiwum Lekko Stronniczego";
  }, [route.name]);
}

function useScrollTopOnPageChange(key: string) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);
}

function Page({ route }: { route: Route }) {
  switch (route.name) {
    case "home":
      return <Home />;
    case "search":
      return <Search initialTerm={route.term} />;
    case "episode":
      return <Episode videoId={route.videoId} seconds={route.seconds} reading={route.reading} />;
    case "lore":
      return <LoreIndex />;
    case "loreEntry":
      return <LoreEntryPage slug={route.slug} />;
    case "ranking":
      return <Ranking />;
    case "timeline":
      return <Timeline />;
    case "people":
      return <PeopleIndex />;
    case "person":
      return <PersonPage slug={route.slug} />;
    case "higherLower":
      return <HigherLower />;
    case "random":
      return <RandomMoment />;
    case "quiz":
      return <Quiz />;
    case "counter":
      return <PhraseCounter initialPhrase={route.phrase} />;
    case "soundboard":
      return <Soundboard />;
    case "vault":
      return <Vault />;
    case "vaultModeration":
      return <VaultModeration />;
    case "faq":
      return <Faq />;
    case "feedback":
      return <Feedback initialText={route.text} from={route.from} />;
    case "notFound":
      return <NotFound />;
  }
}

export default function App() {
  const route = useRoute();
  const key = pageKey(route);
  useDocumentTitle(route);
  useScrollTopOnPageChange(key);
  return (
    <Layout>
      <Page key={key} route={route} />
    </Layout>
  );
}
