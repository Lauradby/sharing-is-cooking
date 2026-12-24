import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Check,
  Copy,
  Printer,
  Share2,
  X,
} from "lucide-react";
import type { Recipe } from "./schema";
import { link, recipePath } from "./data";
import { Counter, Insta, Photo, cookText } from "./shared";
import { byPerson, amount, stepsFor, format, shopping } from "./kitchen";
import { preferred, save } from "./storage";

function Cooking({
  title,
  steps,
  close,
}: {
  title: string;
  steps: string[];
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, go] = useState(0),
    [awake, report] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    async function request() {
      if (disposed || document.hidden || !navigator.wakeLock) return;
      try {
        const active = await navigator.wakeLock.request("screen");
        if (disposed) {
          await active.release();
          return;
        }
        lock = active;
        report(true);
        active.addEventListener("release", () => {
          if (!disposed && lock === active) report(false);
        });
      } catch {
        report(false);
      }
    }
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
      dialog.close();
    };
  }, []);
  return (
    <dialog ref={ref} aria-label="Mode cuisine" onCancel={close}>
      <div className="dialog-top">
        <b>{title}</b>
        <button
          aria-label="Quitter le mode cuisine"
          className="icon"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <div aria-live="polite">
        <h2>
          Étape {index + 1} sur {steps.length}
        </h2>
        <p>{steps[index]}</p>
      </div>
      <div className="dialog-foot">
        <span className="note">
          {awake
            ? "Écran maintenu allumé"
            : "La mise en veille reste possible."}
        </span>
        <div className="actions">
          <button
            aria-label="Étape précédente"
            className="action"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <ArrowLeft />
          </button>
          {index === steps.length - 1 ? (
            <button className="primary" onClick={close}>
              Terminer <Check />
            </button>
          ) : (
            <button className="primary" onClick={() => go(index + 1)}>
              Suivant <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
function Ingredients({
  r,
  ratio,
  n,
  change,
  copy,
}: {
  r: Recipe;
  ratio: number;
  n: number;
  change: (n: number) => void;
  copy: () => void;
}) {
  const [checked, mark] = useState<number[]>([]);
  const scalable =
    !r.locked &&
    r.ingredients.some((i) => i.quantity != null && i.scaling !== "fixed");
  const unit = r.yieldUnit || "personne";
  return (
    <section className="ingredients">
      <h2>Ingrédients</h2>
      {scalable && (
        <Counter
          value={n}
          min={r.servings ? 1 : 0.5}
          max={r.servings ? 100 : 10}
          step={r.servings ? 1 : 0.5}
          label={
            r.servings
              ? n + " " + unit + (n > 1 ? "s" : "")
              : "× " + format(n) + " la recette"
          }
          change={change}
        />
      )}
      {!r.servings && !r.locked && (
        <p className="note">
          {scalable
            ? "Portions non précisées. Seules les quantités indiquées sont multipliées."
            : "Quantités et portions à ton goût. La publication ne donne pas de mesures."}
        </p>
      )}
      {!scalable && !!r.servings && (
        <p>
          {r.servings} {unit}
          {r.servings > 1 ? "s" : ""}
        </p>
      )}
      {r.scalingNote && <p className="note">{r.scalingNote}</p>}
      <ul>
        {r.ingredients.map((i, k) => (
          <li key={k}>
            {i.group && i.group !== r.ingredients[k - 1]?.group && (
              <h3>{i.group}</h3>
            )}
            <label>
              <input
                type="checkbox"
                checked={checked.includes(k)}
                onChange={() =>
                  mark(
                    checked.includes(k)
                      ? checked.filter((v) => v !== k)
                      : [...checked, k],
                  )
                }
              />
              <span>
                {i.quantity != null && <strong>{amount(i, ratio)} · </strong>}
                {i.name}
                {i.note && <small> ({i.note})</small>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button className="action" onClick={copy}>
        <Copy size={18} />
        Copier la liste de courses
      </button>
      {!!checked.length && (
        <button className="textlink" onClick={() => mark([])}>
          Tout décocher
        </button>
      )}
    </section>
  );
}
export function RecipePage({ r }: { r: Recipe }) {
  const [n, setN] = useState(r.servings || 1),
    [cooking, setCooking] = useState(false),
    [message, notify] = useState(""),
    [manual, fallback] = useState("");
  const ratio = n / (r.servings || 1);
  const steps = stepsFor(r, ratio);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const count = Number(params.get(byPerson(r) ? "personnes" : "quantite"));
    if (
      !r.locked &&
      count > 0 &&
      count <= (r.servings ? 100 : 10) &&
      Number.isInteger(count * (r.servings ? 1 : 2))
    )
      setN(count);
    else if (byPerson(r) && preferred()) setN(preferred());
  }, [r]);
  function change(v: number) {
    setN(v);
    if (byPerson(r)) save("people", v);
    history.replaceState(
      null,
      "",
      link(recipePath(r)) +
        "?" +
        (byPerson(r) ? "personnes" : "quantite") +
        "=" +
        v,
    );
  }
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 3400);
    return () => clearTimeout(id);
  }, [message]);
  async function copy(text: string, status: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(status);
    } catch {
      fallback(text);
    }
  }
  async function share() {
    const url = new URL(link(recipePath(r)), location.origin);
    if (byPerson(r) || n !== (r.servings || 1))
      url.searchParams.set(byPerson(r) ? "personnes" : "quantite", String(n));
    if (navigator.share) {
      try {
        await navigator.share({ title: r.title, url: url.href });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await copy(url.href, "Lien copié !");
  }
  return (
    <article className="wrap recipe">
      <a className="textlink back" href={link("recettes")}>
        <ArrowLeft size={18} />
        Toutes les recettes
      </a>
      <div className="intro">
        <div className="hero-photo">
          <Photo r={r} large eager />
        </div>
        <div>
          <div className="eyebrow">{r.categories.join(" · ")}</div>
          <h1>{r.title}</h1>
          {r.description && <p>{r.description}</p>}
          {r.credits && (
            <p className="credit">
              Par {r.credits.join(" et ")}
              {r.inspiration && " · Inspiré de " + r.inspiration}
            </p>
          )}
          <div className="times">
            {r.prepMin != null && <b>Préparation {r.prepMin} min</b>}
            {r.cookMin != null && (
              <b>
                {!!r.cookMin && "Cuisson "}
                {cookText(r)}
              </b>
            )}
            {r.totalMin != null && <b>Total {r.totalMin} min</b>}
          </div>
          {r.timeNote && <p className="note">{r.timeNote}</p>}
          <div className="actions">
            <button className="action" onClick={share}>
              <Share2 size={18} />
              Partager
            </button>
            <button className="action" onClick={() => window.print()}>
              <Printer size={18} />
              Imprimer
            </button>
          </div>
          {r.source && (
            <a
              className="textlink origin"
              href={r.source}
              target="_blank"
              rel="noreferrer"
            >
              <Insta />
              Publication Instagram
            </a>
          )}
        </div>
      </div>
      <div className="method">
        <Ingredients
          r={r}
          n={n}
          ratio={ratio}
          change={change}
          copy={() => copy(shopping(r, ratio), "Liste de courses copiée !")}
        />
        <section>
          <div className="section-title">
            <h2>Préparation</h2>
            <button className="primary" onClick={() => setCooking(true)}>
              <ChefHat size={20} />
              Mode cuisine
            </button>
          </div>
          <ol>
            {steps.map((s, k) => (
              <li key={k}>{s}</li>
            ))}
          </ol>
        </section>
      </div>
      <div className={message ? "toast" : "sr"} role="status">
        {message}
      </div>
      {cooking && (
        <Cooking
          title={r.title}
          steps={steps}
          close={() => setCooking(false)}
        />
      )}
      {manual && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          aria-label="Copie manuelle"
          onCancel={() => fallback("")}
        >
          <h2>À copier</h2>
          <p>
            La copie automatique est indisponible. Sélectionne le texte pour le
            copier.
          </p>
          <textarea
            aria-label="Texte à copier"
            readOnly
            value={manual}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button className="primary" onClick={() => fallback("")}>
            Fermer
          </button>
        </dialog>
      )}
    </article>
  );
}
