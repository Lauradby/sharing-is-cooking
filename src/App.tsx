import { Home } from "./Home";
import { RecipePage } from "./RecipePage";
import { Library, Fridge, Surprise } from "./Discovery";
import { Header, Wordmark, Insta, Empty, Browse } from "./shared";
import { recipePath, instagram, useSite, SiteContext, sites } from "./data";
import type { Language } from "./locale";

function Content({ path }: { path: string }) {
  const { recipes, t, missing } = useSite();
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
          <h1>{missing}</h1>
          <Empty
            heading={t("On retourne en cuisine ?", "Back to the kitchen?")}
          >
            <Browse />
          </Empty>
        </section>
      );
  }
}
export function App({ path, lang }: { path: string; lang: Language }) {
  const { t, paths, link } = sites[lang];
  return (
    <SiteContext.Provider value={sites[lang]}>
      <a className="skip" href="#contenu">
        {t("Aller au contenu", "Skip to content")}
      </a>
      <Header path={path} />
      <main id="contenu">
        <Content path={path} />
      </main>
      <footer>
        <div className="wrap">
          <Wordmark />
          <a href={link("on-mange-quoi")}>{paths["on-mange-quoi"]}</a>
          <a href={link("frigo")}>{paths.frigo}</a>
          <a href={instagram} target="_blank" rel="noreferrer">
            <Insta /> @sharing_is_cooking_
          </a>
        </div>
      </footer>
    </SiteContext.Provider>
  );
}
