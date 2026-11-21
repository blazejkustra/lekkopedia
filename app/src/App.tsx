import { useState, type FormEvent } from "react";
import { EpisodeList } from "./EpisodeList.tsx";
import { EpisodePage } from "./EpisodePage.tsx";
import { SearchPage } from "./SearchPage.tsx";
import { searchHref, useRoute, type Route } from "./routes.ts";

function SearchForm({ initialTerm }: { initialTerm: string }) {
  const [term, setTerm] = useState(initialTerm);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    window.location.hash = searchHref(term.trim());
  };
  return (
    <form className="search-form" onSubmit={submit} role="search">
      <input
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Szukaj w tematach i transkrypcjach"
        aria-label="Szukaj"
      />
      <button type="submit">Szukaj</button>
    </form>
  );
}

function Page({ route }: { route: Route }) {
  if (route.name === "episode") {
    return <EpisodePage videoId={route.videoId} seconds={route.seconds} />;
  }
  if (route.name === "search") {
    return <SearchPage term={route.term} />;
  }
  return <EpisodeList />;
}

export default function App() {
  const route = useRoute();
  const initialTerm = route.name === "search" ? route.term : "";
  return (
    <>
      <header className="site-header">
        <a className="site-name" href="#/">
          Lekko Stronniczy: archiwum odcinków
        </a>
        <SearchForm key={initialTerm} initialTerm={initialTerm} />
      </header>
      <main>
        <Page route={route} />
      </main>
    </>
  );
}
