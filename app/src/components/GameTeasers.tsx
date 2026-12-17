import type { ReactNode } from "react";
import { usePhrasesTop } from "../data/content.ts";
import type { PhraseStat } from "../data/types.ts";
import { countLabel } from "../lib/format.ts";
import { Link, paths } from "../lib/router.tsx";

function GameRow({ href, title, children }: { href: string; title: string; children: ReactNode }) {
  return (
    <li>
      <Link className="row-link" href={href}>
        <h3 className="row-title">{title}</h3>
        <span className="row-text">{children}</span>
      </Link>
    </li>
  );
}

function CounterText({ phrase }: { phrase: PhraseStat | undefined }) {
  if (!phrase) {
    return <>Policz dowolną frazę we wszystkich odcinkach.</>;
  }
  return (
    <>
      „{phrase.phrase}” padło <strong>{countLabel(phrase.count, "raz", "razy", "razy")}</strong>. Policz swoją frazę.
    </>
  );
}

function useTopPhrase() {
  const phrases = usePhrasesTop();
  return phrases ? [...phrases].sort((a, b) => b.count - a.count)[0] : undefined;
}

export function GameTeasers() {
  const topPhrase = useTopPhrase();
  return (
    <section className="home-games" aria-labelledby="home-games-title">
      <div className="section-head">
        <h2 id="home-games-title">Zagraj</h2>
      </div>
      <ul className="rows game-rows">
        <GameRow href={paths.random()} title="Losuj moment">
          Jedna przypadkowa minuta z archiwum. Kręć, aż trafi się perełka.
        </GameRow>
        <GameRow href={paths.higherLower()} title="Wyżej czy niżej">
          Który odcinek obejrzało więcej osób?
        </GameRow>
        <GameRow href={paths.quiz()} title="Jesteś prawdziwym fanem LS?">
          Dziesięć pytań, łatwych albo trudnych. Pani Kasia zdałaby za pierwszym razem.
        </GameRow>
        <GameRow href={paths.counter(topPhrase?.phrase)} title="Ile razy padło">
          <CounterText phrase={topPhrase} />
        </GameRow>
      </ul>
    </section>
  );
}
