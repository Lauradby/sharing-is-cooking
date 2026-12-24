import { Home } from "./Home";
import { RecipePage } from "./RecipePage";
import { Library, Fridge, Surprise } from "./Discovery";
import { Header, Wordmark, Insta, Empty, Browse } from "./shared";
import { recipes, recipePath, instagram, link } from "./data";

function Content({ path }: { path: string }) {
  const r = recipes.find((r) => recipePath(r) === path);
  if (r) return <RecipePage r={r} />;
  switch (path) {
    case "":
      return <Home />;
    case "recettes":
      return <Library />;
    case "frigo":
      return <Fridge />;
    case "on-mange-quoi":
      return <Surprise />;
    default:
      return (
        <section className="wrap sub">
          <h1>Page introuvable</h1>
          <Empty heading="On retourne en cuisine ?">
            <Browse />
          </Empty>
        </section>
      );
  }
}
export function App({ path }: { path: string }) {
  return (
    <>
      <a className="skip" href="#contenu">
        Aller au contenu
      </a>
      <Header path={path} />
      <main id="contenu">
        <Content path={path} />
      </main>
      <footer>
        <div className="wrap">
          <Wordmark />
          <a href={link("on-mange-quoi")}>On mange quoi ?</a>
          <a href={link("frigo")}>Dans mon frigo</a>
          <a href={instagram} target="_blank" rel="noreferrer">
            <Insta /> @sharing_is_cooking_
          </a>
        </div>
      </footer>
    </>
  );
}
