import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Dices,
  Plus,
  RotateCcw,
  Search,
  X,
  Leaf,
  Refrigerator,
} from "lucide-react";
import { base, useSite, recipes, recipePath } from "./data";
import { yieldText } from "./locale";
import type { Recipe } from "./schema";
import {
  matches,
  collections,
  clean,
  draw,
  withinTime,
  fridge,
  byPerson,
} from "./kitchen";
import { Card, Counter, Empty, Grid, Photo } from "./shared";
import { preferred, save } from "./storage";

// Search both texts on the original recipe, independent of the display order.
const sources = new Map(recipes.map((r) => [r.id, r]));
const categories = Array.from(
  new Set(recipes.flatMap((r) => r.categories)),
).filter((c) => c !== "Végétarien");
const groups = collections.filter((c) => recipes.some(c.matches));
const timings = [
  ["prepMin", "Préparation"],
  ["totalMin", "Temps total"],
  ["cookMin", "Cuisson"],
] as const;
const times = timings.flatMap(([field, label]) => {
  let previous = 0;
  return [0, 15, 30, 45, 60, 90, 120, 180, 240, 360].flatMap((n) => {
    const value = field + "/" + n;
    const count = recipes.filter((r) => withinTime(r, value)).length;
    if (count === previous) return [];
    previous = count;
    return [{ value, label: n ? label : "Sans cuisson", n }];
  });
});
const initial = {
  category: "",
  veggie: false,
  duration: "",
  collection: "",
  q: "",
};
type Filters = typeof initial;
function compatible(f: Filters, items: Recipe[]) {
  const group = groups.find((g) => g.name === f.collection);
  return items.filter(
    (r) =>
      (!group || group.matches(r)) &&
      (!f.category || r.categories.includes(f.category)) &&
      (!f.veggie || r.categories.includes("Végétarien")) &&
      withinTime(r, f.duration) &&
      matches(sources.get(r.id)!, f.q),
  );
}
function FiltersRow({
  f,
  set,
  game = false,
  children,
}: {
  f: Filters;
  set: (f: Filters) => void;
  game?: boolean;
  children?: React.ReactNode;
}) {
  const { t, label } = useSite();
  return (
    <>
      <label>
        <span className={game ? "" : "sr"}>
          {t("Type de repas", "Meal type")}
        </span>
        <select
          value={f.category}
          onChange={(e) => set({ ...f, category: e.target.value })}
        >
          <option value="">{t("Tous les repas", "All meals")}</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
      </label>
      {children}
      {!!times.length && (
        <label>
          <span className={game ? "" : "sr"}>
            {t("Temps disponible", "Time available")}
          </span>
          <select
            value={f.duration}
            onChange={(e) => set({ ...f, duration: e.target.value })}
          >
            <option value="">
              {game
                ? t("Peu importe", "Any time")
                : t("Toutes les durées", "All times")}
            </option>
            {times.map((time) => (
              <option key={time.value} value={time.value}>
                {label(time.label)}
                {time.n ? " ≤ " + time.n + " min" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {recipes.some((r) => r.categories.includes("Végétarien")) && (
        <button
          className="veg"
          aria-pressed={f.veggie}
          onClick={() => set({ ...f, veggie: !f.veggie })}
        >
          <Leaf size={18} />
          {label("Végétarien")}
        </button>
      )}
    </>
  );
}
function DurationNote({ value }: { value: string }) {
  const { t } = useSite();
  if (!value) return null;
  return (
    <p className="note">
      {value.startsWith("cook")
        ? t(
            "Cuisson uniquement, hors préparation et repos. ",
            "Cooking time only, excluding prep and resting time. ",
          )
        : ""}
      {t(
        "Les recettes sans durée correspondante sont exclues.",
        "Recipes without a time for this step are excluded.",
      )}
    </p>
  );
}
export function Library() {
  const { t, recipes: localRecipes, label, link } = useSite();
  const [f, update] = useState(initial);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    update({
      ...initial,
      q: params.get("q") || "",
      category: categories.find((c) => c === params.get("category")) || "",
      collection:
        groups.find((g) => g.name === params.get("collection"))?.name || "",
      veggie: params.has("veggie"),
      duration:
        times.find((t) => t.value === params.get("duration"))?.value || "",
    });
  }, []);
  function set(next: Filters) {
    update(next);
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, String(v));
    history.replaceState(
      null,
      "",
      link("recettes") + (params.size ? "?" + params : ""),
    );
  }
  const items = compatible(f, localRecipes);
  const reset = (
    <button className="textlink" onClick={() => set(initial)}>
      <RotateCcw size={17} />
      {t("Effacer les filtres", "Clear filters")}
    </button>
  );
  return (
    <section className="wrap sub">
      <h1>
        {t("Toutes les", "All")}{" "}
        <span className="ink">{t("recettes", "recipes")}</span>
      </h1>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label={t("Rechercher une recette", "Search recipes")}
            placeholder={t(
              "Une recette, un ingrédient…",
              "A recipe, an ingredient…",
            )}
            value={f.q}
            onChange={(e) => set({ ...f, q: e.target.value })}
          />
        </label>
        <FiltersRow f={f} set={set} />
        {!!groups.length && (
          <label>
            <span className="sr">Collections</span>
            <select
              value={f.collection}
              onChange={(e) => set({ ...f, collection: e.target.value })}
            >
              <option value="">Collections</option>
              {groups.map((g) => (
                <option key={g.name} value={g.name}>
                  {label(g.name)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <DurationNote value={f.duration} />
      <div className="resultcount">
        <span role="status">
          {items.length} {t("recette", "recipe")}
          {items.length !== 1 ? "s" : ""}
        </span>
        {!!items.length && Object.values(f).some(Boolean) && reset}
      </div>
      {items.length ? (
        <Grid items={items} />
      ) : (
        <Empty>
          <p>
            {t(
              "Essaie un autre mot ou élargis ta sélection.",
              "Try another search or choose fewer filters.",
            )}
          </p>
          {reset}
        </Empty>
      )}
    </section>
  );
}
export function Fridge() {
  const { t, recipes } = useSite();
  const [terms, set] = useState<string[]>([]),
    [text, write] = useState("");
  function add() {
    const incoming = text
      .split(/[,;\n]+/)
      .map((x) => x.trim())
      .filter((x) => clean(x));
    set([
      ...new Map([...terms, ...incoming].map((x) => [clean(x), x])).values(),
    ]);
    write("");
  }
  const results = recipes
    .map((r) => ({ r, hits: fridge(r, terms) }))
    .filter((m) => m.hits.length)
    .sort((a, b) => b.hits.length - a.hits.length);
  return (
    <section className="wrap sub">
      <h1>
        {t("Dans mon", "In my")}{" "}
        <span className="ink">{t("frigo", "fridge")}</span>
      </h1>
      <p>
        {t(
          "Ajoute ce que tu as sous la main, un ingrédient à la fois ou séparés par des virgules.",
          "Add what you have on hand, one ingredient at a time or separated by commas.",
        )}
      </p>
      <form
        className="fridge"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="search">
          <Refrigerator />
          <input
            value={text}
            onChange={(e) => write(e.target.value)}
            aria-label={t("Ingrédients disponibles", "Ingredients on hand")}
            placeholder={t("Tomate, ail, basilic…", "Tomato, garlic, basil…")}
          />
        </label>
        <button className="primary" disabled={!clean(text)}>
          <Plus />
          {t("Ajouter", "Add")}
        </button>
      </form>
      <div className="chips">
        {terms.map((term) => (
          <button
            key={term}
            aria-label={t("Enlever ", "Remove ") + term}
            onClick={() => set(terms.filter((k) => k !== term))}
          >
            {term}
            <X size={16} />
          </button>
        ))}
        {!!terms.length && (
          <button className="textlink" onClick={() => set([])}>
            {t("Tout effacer", "Clear all")}
          </button>
        )}
      </div>
      {!terms.length ? (
        <div className="suggest">
          <h2>{t("Quelques idées", "A few ideas")}</h2>
          <div className="chips">
            {Array.from(
              new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.name))),
            )
              .filter((n) => n.length < 14)
              .slice(0, 6)
              .map((n) => (
                <button key={n} onClick={() => set([n])}>
                  <Plus size={16} />
                  {n}
                </button>
              ))}
          </div>
        </div>
      ) : (
        <>
          <p className="note" role="status">
            {results.length} {t("résultat", "result")}
            {results.length === 1 ? "" : "s"}.{" "}
            {t(
              "D’autres ingrédients peuvent être nécessaires. Vérifie la liste de chaque recette.",
              "You may need other ingredients too. Check the list for each recipe.",
            )}
          </p>
          {!results.length ? (
            <Empty>
              <p>
                {t(
                  "Essaie un ingrédient plus simple, par exemple « tomate ».",
                  "Try a simpler ingredient, like “tomato”.",
                )}
              </p>
            </Empty>
          ) : (
            [true, false].map((all) => {
              const rows = results.filter(
                (m) => (m.hits.length === terms.length) === all,
              );
              return rows.length ? (
                <section className="match" key={String(all)}>
                  <h2>
                    {all
                      ? t(
                          "Avec tous tes ingrédients",
                          "With all your ingredients",
                        )
                      : t(
                          "Avec une partie de tes ingrédients",
                          "With some of your ingredients",
                        )}
                  </h2>
                  <div className="grid">
                    {rows.map(({ r, hits }) => (
                      <Card
                        r={r}
                        key={r.id}
                        detail={
                          hits.length +
                          t(" sur ", " of ") +
                          terms.length +
                          " · " +
                          hits.join(", ")
                        }
                      />
                    ))}
                  </div>
                </section>
              ) : null;
            })
          )}
        </>
      )}
    </section>
  );
}
export function Surprise() {
  const { t, recipes: localRecipes, lang, link } = useSite();
  const [f, update] = useState(initial),
    [people, select] = useState(0);
  const [out, setOut] = useState<ReturnType<typeof draw>>({
    choice: undefined,
    history: [],
  });
  const [attempted, tried] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => select(preferred()), []);
  function reset(next: Filters) {
    update(next);
    tried(false);
    setOut({ choice: undefined, history: [] });
  }
  const pool = compatible(f, localRecipes).filter(
    (r) => !people || byPerson(r),
  );
  function play() {
    const next = draw(pool, out.history);
    setOut(next);
    tried(true);
    if (people) save("people", people);
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }
  const r = out.choice;
  return (
    <div className="paper game">
      <section className="wrap game-grid">
        <div>
          <h1>
            {t("On mange", "What shall we")}{" "}
            <span className="ink">{t("quoi ?", "cook?")}</span>
          </h1>
          <p>
            {t(
              "Donne tes envies ou laisse le hasard choisir.",
              "Tell us what you fancy or leave it to chance.",
            )}
          </p>
          <div className="controls">
            <FiltersRow f={f} set={reset} game>
              <div>
                <span>{t("Nombre de personnes", "Number of people")}</span>
                <Counter
                  value={people}
                  min={0}
                  change={(n) => {
                    select(n);
                    reset(f);
                    save("people", n);
                  }}
                  label={
                    people
                      ? t(people + " pers.", yieldText(people, lang))
                      : t("Au choix", "Any")
                  }
                />
              </div>
            </FiltersRow>
          </div>
          {!!people && (
            <p className="note">
              {t(
                "Uniquement les recettes dont les portions sont connues et ajustables.",
                "Only recipes with a known, adjustable serving size are included.",
              )}
            </p>
          )}
          <DurationNote value={f.duration} />
          <div className="actions">
            {(!r || pool.length > 1) && (
              <button className="primary" onClick={play}>
                <Dices />
                {r
                  ? t("Une autre idée", "Another idea")
                  : t("Surprends-moi !", "Surprise me!")}
              </button>
            )}
            {(!!people || Object.values(f).some(Boolean)) && (
              <button
                className="textlink"
                onClick={() => {
                  select(0);
                  save("people", 0);
                  reset(initial);
                }}
              >
                {t("Tout effacer", "Clear all")}
              </button>
            )}
          </div>
        </div>
        <div className="reveal" tabIndex={-1} ref={result} aria-live="polite">
          {r ? (
            <div className="pick" key={r.id}>
              <Photo r={r} eager />
              <h2>{r.title}</h2>
              {pool.length === 1 && (
                <p>
                  {t(
                    "Seule recette de cette sélection.",
                    "This is the only recipe that matches.",
                  )}
                </p>
              )}
              <a
                className="primary"
                href={
                  link(recipePath(r)) +
                  (people ? t("?personnes=", "?people=") + people : "")
                }
              >
                {t("C’est parti !", "Let’s cook!")} <ArrowRight />
              </a>
            </div>
          ) : attempted ? (
            <Empty
              heading={t("Aucune recette compatible", "No matching recipes")}
            >
              <p>
                {t(
                  "Retire un critère ou tente le coup sans filtre.",
                  "Remove a filter or try again with no filters.",
                )}
              </p>
              <button
                className="textlink"
                onClick={() => {
                  select(0);
                  save("people", 0);
                  reset(initial);
                }}
              >
                {t("Retirer tous les critères", "Remove all filters")}
              </button>
            </Empty>
          ) : (
            <div className="mystery" aria-hidden="true">
              <img src={base + "images/brand/poele.svg"} alt="" />
              <span>{t("La recette mystère", "Mystery recipe")}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
