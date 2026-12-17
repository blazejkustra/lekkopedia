import { ChlopaOrigin } from "../components/ChlopaNieMa.tsx";
import { Sticker } from "../components/Sticker.tsx";
import { Link, paths } from "../lib/router.tsx";

export function NotFound() {
  return (
    <div className="page page-narrow page-404">
      <div className="head-404">
        <div>
          <p className="display code-404">404</p>
          <h1>Chłopa nie ma. Tej strony też.</h1>
        </div>
        <Sticker name="szok" height={160} tilt={-8} eager />
      </div>
      <p className="lead">
        Może link się uciął, a może strona wyłączyła się przy pierwszym angielskim słowie. Wróć na <Link href={paths.home()}>start</Link> albo{" "}
        <Link href={paths.random()}>wylosuj moment</Link>.
      </p>
      <ChlopaOrigin />
    </div>
  );
}
