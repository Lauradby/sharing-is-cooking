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
import { useSite, recipePath } from "./data";
import { yieldText } from "./locale";
import { Counter, Insta, Photo, cookText } from "./shared";
import { byPerson, amount, stepsFor, formatNumber, shopping } from "./kitchen";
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
  const { t } = useSite();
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
    <dialog
      ref={ref}
      aria-label={t("Mode cuisine", "Cooking mode")}
      onCancel={close}
    >
      <div className="dialog-top">
        <b>{title}</b>
        <button
          aria-label={t("Quitter le mode cuisine", "Exit cooking mode")}
          className="icon"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <div aria-live="polite">
        <h2>
          {t("Étape", "Step")} {index + 1} {t("sur", "of")} {steps.length}
        </h2>
        <p>{steps[index]}</p>
      </div>
      <div className="dialog-foot">
        <span className="note">
          {awake
            ? t("Écran maintenu allumé", "Screen stays on")
            : t(
                "La mise en veille reste possible.",
                "Your screen may go to sleep.",
              )}
        </span>
        <div className="actions">
          <button
            aria-label={t("Étape précédente", "Previous step")}
            className="action"
            disabled={!index}
            onClick={() => go(index - 1)}
          >
            <ArrowLeft />
          </button>
          {index === steps.length - 1 ? (
            <button className="primary" onClick={close}>
              {t("Terminer", "Finish")} <Check />
            </button>
          ) : (
            <button className="primary" onClick={() => go(index + 1)}>
              {t("Suivant", "Next")} <ArrowRight />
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
  const { t, lang } = useSite();
  return (
    <section className="ingredients">
      <h2>{t("Ingrédients", "Ingredients")}</h2>
      {scalable && (
        <Counter
          value={n}
          min={r.servings ? 1 : 0.5}
          max={r.servings ? 100 : 10}
          step={r.servings ? 1 : 0.5}
          label={
            r.servings
              ? yieldText(n, lang, r.yieldUnit)
              : t(
                  "× " + formatNumber(n, lang) + " la recette",
                  formatNumber(n, lang) + " × recipe",
                )
          }
          change={change}
        />
      )}
      {!r.servings && !r.locked && (
        <p className="note">
          {scalable
            ? t(
                "Portions non précisées. Seules les quantités indiquées sont multipliées.",
                "No serving size was given. Only the listed quantities change.",
              )
            : t(
                "Quantités et portions à ton goût. La publication ne donne pas de mesures.",
                "Use as much as you like. The original post doesn’t specify quantities or servings.",
              )}
        </p>
      )}
      {!scalable && !!r.servings && (
        <p>{yieldText(r.servings, lang, r.yieldUnit)}</p>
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
                {i.quantity != null && (
                  <strong>{amount(i, ratio, lang)} · </strong>
                )}
                {i.name}
                {i.note && <small> ({i.note})</small>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <button className="action" onClick={copy}>
        <Copy size={18} />
        {t("Copier la liste de courses", "Copy shopping list")}
      </button>
      {!!checked.length && (
        <button className="textlink" onClick={() => mark([])}>
          {t("Tout décocher", "Uncheck all")}
        </button>
      )}
    </section>
  );
}
export function RecipePage({ r }: { r: Recipe }) {
  const { t, link, paths, label, lang } = useSite();
  const [n, setN] = useState(r.servings || 1),
    [cooking, setCooking] = useState(false),
    [message, notify] = useState(""),
    [manual, fallback] = useState("");
  const countKey = byPerson(r)
    ? t("personnes", "people")
    : t("quantite", "quantity");
  const ratio = n / (r.servings || 1);
  const steps = stepsFor(r, ratio, lang);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const count = Number(params.get(countKey));
    if (
      !r.locked &&
      count > 0 &&
      count <= (r.servings ? 100 : 10) &&
      Number.isInteger(count * (r.servings ? 1 : 2))
    )
      setN(count);
    else if (byPerson(r) && preferred()) setN(preferred());
  }, [r, countKey]);
  function change(v: number) {
    setN(v);
    if (byPerson(r)) save("people", v);
    history.replaceState(
      null,
      "",
      link(recipePath(r)) + "?" + countKey + "=" + v,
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
      url.searchParams.set(countKey, String(n));
    if (navigator.share) {
      try {
        await navigator.share({ title: r.title, url: url.href });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await copy(url.href, t("Lien copié !", "Link copied!"));
  }
  return (
    <article className="wrap recipe">
      <a className="textlink back" href={link("recettes")}>
        <ArrowLeft size={18} />
        {paths.recettes}
      </a>
      <div className="intro">
        <div className="hero-photo">
          <Photo r={r} large eager />
        </div>
        <div>
          <div className="eyebrow">{r.categories.map(label).join(" · ")}</div>
          <h1>{r.title}</h1>
          {r.description && <p>{r.description}</p>}
          {r.credits && (
            <p className="credit">
              {t("Par", "By")} {r.credits.join(t(" et ", " and "))}
              {r.inspiration &&
                t(" · Inspiré de ", " · Inspired by ") + r.inspiration}
            </p>
          )}
          <div className="times">
            {r.prepMin != null && (
              <b>
                {t("Préparation", "Prep")} {r.prepMin} min
              </b>
            )}
            {r.cookMin != null && (
              <b>
                {!!r.cookMin && t("Cuisson ", "Cook ")}
                {cookText(r, lang)}
              </b>
            )}
            {r.totalMin != null && <b>Total {r.totalMin} min</b>}
          </div>
          {r.timeNote && <p className="note">{r.timeNote}</p>}
          <div className="actions">
            <button className="action" onClick={share}>
              <Share2 size={18} />
              {t("Partager", "Share")}
            </button>
            <button className="action" onClick={() => window.print()}>
              <Printer size={18} />
              {t("Imprimer", "Print")}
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
              {t("Publication Instagram", "Original Instagram post")}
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
          copy={() =>
            copy(
              shopping(r, ratio, lang),
              t("Liste de courses copiée !", "Shopping list copied!"),
            )
          }
        />
        <section>
          <div className="section-title">
            <h2>{t("Préparation", "Method")}</h2>
            <button className="primary" onClick={() => setCooking(true)}>
              <ChefHat size={20} />
              {t("Mode cuisine", "Cooking mode")}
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
          aria-label={t("Copie manuelle", "Copy manually")}
          onCancel={() => fallback("")}
        >
          <h2>{t("À copier", "Copy this text")}</h2>
          <p>
            {t(
              "La copie automatique est indisponible. Sélectionne le texte pour le copier.",
              "Automatic copying isn’t available. Select the text to copy it.",
            )}
          </p>
          <textarea
            aria-label={t("Texte à copier", "Text to copy")}
            readOnly
            value={manual}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button className="primary" onClick={() => fallback("")}>
            {t("Fermer", "Close")}
          </button>
        </dialog>
      )}
    </article>
  );
}
