import { ChlopaNieMa } from "../components/ChlopaNieMa.tsx";
import { Sticker } from "../components/Sticker.tsx";
import { Link, paths } from "../lib/router.tsx";

export function NotFound() {
  return (
    <div className="page page-narrow page-404">
      <div className="head-404">
        <p className="code-404">404</p>
        <Sticker name="szok" height={150} tilt={-8} eager />
      </div>
      <ChlopaNieMa title="Chłopa nie ma. Tej strony też." withSticker={false}>
        <p>
          Może link się uciął, a może strona wyłączyła się przy pierwszym angielskim słowie. Wróć na <Link href={paths.home()}>start</Link> albo{" "}
          <Link href={paths.random()}>wylosuj moment</Link>.
        </p>
      </ChlopaNieMa>
    </div>
  );
}
