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
import { base, link, recipes, recipePath } from "./data";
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
    return [{ value, label: n ? label + " ≤ " + n + " min" : "Sans cuisson" }];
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
function compatible(f: Filters) {
  const group = groups.find((g) => g.name === f.collection);
  return recipes.filter(
    (r) =>
      (!group || group.matches(r)) &&
      (!f.category || r.categories.includes(f.category)) &&
      (!f.veggie || r.categories.includes("Végétarien")) &&
      withinTime(r, f.duration) &&
      matches(r, f.q),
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
  return (
    <>
      <label>
        <span className={game ? "" : "sr"}>Type de repas</span>
        <select
          value={f.category}
          onChange={(e) => set({ ...f, category: e.target.value })}
        >
          <option value="">Tous les repas</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      {children}
      {!!times.length && (
        <label>
          <span className={game ? "" : "sr"}>Temps disponible</span>
          <select
            value={f.duration}
            onChange={(e) => set({ ...f, duration: e.target.value })}
          >
            <option value="">
              {game ? "Peu importe" : "Toutes les durées"}
            </option>
            {times.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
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
          Végétarien
        </button>
      )}
    </>
  );
}
function DurationNote({ value }: { value: string }) {
  if (!value) return null;
  return (
    <p className="note">
      {value.startsWith("cook")
        ? "Cuisson uniquement, hors préparation et repos. "
        : ""}
      Les recettes sans durée correspondante sont exclues.
    </p>
  );
}
export function Library() {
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
  const items = compatible(f);
  const reset = (
    <button className="textlink" onClick={() => set(initial)}>
      <RotateCcw size={17} />
      Effacer les filtres
    </button>
  );
  return (
    <section className="wrap sub">
      <h1>
        Toutes les <span className="ink">recettes</span>
      </h1>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Rechercher une recette"
            placeholder="Une recette, un ingrédient…"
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
                <option key={g.name}>{g.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <DurationNote value={f.duration} />
      <div className="resultcount">
        <span role="status">
          {items.length} recette{items.length !== 1 ? "s" : ""}
        </span>
        {!!items.length && Object.values(f).some(Boolean) && reset}
      </div>
      {items.length ? (
        <Grid items={items} />
      ) : (
        <Empty>
          <p>Essaie un autre mot ou élargis ta sélection.</p>
          {reset}
        </Empty>
      )}
    </section>
  );
}
export function Fridge() {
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
        Dans mon <span className="ink">frigo</span>
      </h1>
      <p>
        Ajoute ce que tu as sous la main, un ingrédient à la fois ou séparés par
        des virgules.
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
            aria-label="Ingrédients disponibles"
            placeholder="Tomate, ail, basilic…"
          />
        </label>
        <button className="primary" disabled={!clean(text)}>
          <Plus />
          Ajouter
        </button>
      </form>
      <div className="chips">
        {terms.map((t) => (
          <button
            key={t}
            aria-label={"Enlever " + t}
            onClick={() => set(terms.filter((k) => k !== t))}
          >
            {t}
            <X size={16} />
          </button>
        ))}
        {!!terms.length && (
          <button className="textlink" onClick={() => set([])}>
            Tout effacer
          </button>
        )}
      </div>
      {!terms.length ? (
        <div className="suggest">
          <h2>Quelques idées</h2>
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
            {results.length} résultat{results.length === 1 ? "" : "s"}. D’autres
            ingrédients peuvent être nécessaires. Vérifie la liste de chaque
            recette.
          </p>
          {!results.length ? (
            <Empty>
              <p>Essaie un ingrédient plus simple, par exemple « tomate ».</p>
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
                      ? "Avec tous tes ingrédients"
                      : "Avec une partie de tes ingrédients"}
                  </h2>
                  <div className="grid">
                    {rows.map(({ r, hits }) => (
                      <Card
                        r={r}
                        key={r.id}
                        detail={
                          hits.length +
                          " sur " +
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
  const pool = compatible(f).filter((r) => !people || byPerson(r));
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
            On mange <span className="ink">quoi ?</span>
          </h1>
          <p>Donne tes envies ou laisse le hasard choisir.</p>
          <div className="controls">
            <FiltersRow f={f} set={reset} game>
              <div>
                <span>Nombre de personnes</span>
                <Counter
                  value={people}
                  min={0}
                  change={(n) => {
                    select(n);
                    reset(f);
                    save("people", n);
                  }}
                  label={people ? people + " pers." : "Au choix"}
                />
              </div>
            </FiltersRow>
          </div>
          {!!people && (
            <p className="note">
              Uniquement les recettes dont les portions sont connues et
              ajustables.
            </p>
          )}
          <DurationNote value={f.duration} />
          <div className="actions">
            {(!r || pool.length > 1) && (
              <button className="primary" onClick={play}>
                <Dices />
                {r ? "Une autre idée" : "Surprends-moi !"}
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
                Tout effacer
              </button>
            )}
          </div>
        </div>
        <div className="reveal" tabIndex={-1} ref={result} aria-live="polite">
          {r ? (
            <div className="pick" key={r.id}>
              <Photo r={r} eager />
              <h2>{r.title}</h2>
              {pool.length === 1 && <p>Seule recette de cette sélection.</p>}
              <a
                className="primary"
                href={
                  link(recipePath(r)) + (people ? "?personnes=" + people : "")
                }
              >
                C’est parti ! <ArrowRight />
              </a>
            </div>
          ) : attempted ? (
            <Empty heading="Aucune recette compatible">
              <p>Retire un critère ou tente le coup sans filtre.</p>
              <button
                className="textlink"
                onClick={() => {
                  select(0);
                  save("people", 0);
                  reset(initial);
                }}
              >
                Retirer tous les critères
              </button>
            </Empty>
          ) : (
            <div className="mystery" aria-hidden="true">
              <img src={base + "images/brand/poele.svg"} alt="" />
              <span>La recette mystère</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
