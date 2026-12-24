import { useState, useEffect } from "react";
import { ArrowRight, Clock3, Menu, X, Minus, Plus } from "lucide-react";
import type { Recipe } from "./schema";
import { base, instagram, useSite, recipePath, sites } from "./data";
import { languages, switchQuery, type Language } from "./locale";
export function Insta() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="23"
      height="23"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.3" />
      <circle cx="17.5" cy="6.8" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}
export function Wordmark() {
  const { t, link } = useSite();
  return (
    <a
      className="wordmark"
      href={link()}
      aria-label={t("Sharing is Cooking, accueil", "Sharing is Cooking, home")}
    >
      <img src={base + "images/brand/oeuf.svg"} width="45" height="45" alt="" />
      Sharing is Cooking
    </a>
  );
}
export function Header({ path }: { path: string }) {
  const { link, paths, t, lang } = useSite();
  const [open, set] = useState(false);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        set(false);
        document.getElementById("menu")?.focus();
      }
    }
    if (open) document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  return (
    <header>
      <div className="wrap bar">
        <Wordmark />
        <button
          className="icon mobile"
          id="menu"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="links"
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="links"
          aria-label={t("Navigation principale", "Main navigation")}
          className={open ? "show" : ""}
        >
          {["recettes", "on-mange-quoi", "frigo"].map((p) => (
            <a
              href={link(p)}
              key={p}
              aria-current={path === p ? "page" : undefined}
            >
              {paths[p]}
            </a>
          ))}
        </nav>
        <div className="personal">
          <div
            className="language"
            role="group"
            aria-label={t("Langue", "Language")}
          >
            {languages.map((code) => {
              const name = code === "fr" ? "Français" : "English";
              return code === lang ? (
                <strong key={code} lang={code} aria-current="true" title={name}>
                  {code.toUpperCase()}
                </strong>
              ) : (
                <a
                  key={code}
                  lang={code}
                  hrefLang={code}
                  aria-label={code.toUpperCase() + " · " + name}
                  title={name}
                  href={sites[code].link(path === "404" ? "" : path)}
                  onClick={(event) => {
                    event.currentTarget.search = switchQuery(
                      location.search,
                      code,
                    );
                    event.currentTarget.hash = location.hash;
                  }}
                >
                  {code.toUpperCase()}
                </a>
              );
            })}
          </div>
          <a
            href={instagram}
            aria-label="Instagram"
            target="_blank"
            rel="noreferrer"
          >
            <Insta />
            <span>Instagram</span>
          </a>
        </div>
      </div>
    </header>
  );
}
export const cookText = (r: Recipe, lang: Language) =>
  r.cookMin === 0
    ? lang === "en"
      ? "No cooking"
      : "Sans cuisson"
    : r.cookMin +
      (r.cookMax ? (lang === "en" ? " to " : " à ") + r.cookMax : "") +
      " min";
export function Photo({
  r,
  large = false,
  eager = false,
}: {
  r: Recipe;
  large?: boolean;
  eager?: boolean;
}) {
  const small = base + r.image.replace(".webp", "-sm.webp");
  return (
    <img
      alt={r.alt}
      src={large ? base + r.image : small}
      srcSet={large ? small + " 640w, " + base + r.image + " 1440w" : undefined}
      sizes={
        large
          ? "(max-width: 720px) 90vw, (max-width: 1360px) 43vw, 572px"
          : undefined
      }
      style={r.imagePosition ? { objectPosition: r.imagePosition } : undefined}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
export function Card({
  r,
  detail,
  eager,
}: {
  r: Recipe;
  detail?: string;
  eager?: boolean;
}) {
  const { link, t, label, lang } = useSite();
  return (
    <article className="card">
      <a href={link(recipePath(r))}>
        <div className="photo">
          <Photo r={r} eager={eager} />
        </div>
        <div className="meta">
          <span>{label(r.categories[0])}</span>
          {r.prepMin != null ? (
            <span>
              <Clock3 />
              {t("Prépa.", "Prep")} {r.prepMin} min
            </span>
          ) : r.cookMin != null ? (
            <span>
              <Clock3 />
              {!!r.cookMin && t("Cuisson ", "Cook ")}
              {cookText(r, lang)}
            </span>
          ) : null}
        </div>
        <h3>{r.title}</h3>
        {detail && <p>{detail}</p>}
      </a>
    </article>
  );
}
export function Grid({ items }: { items: Recipe[] }) {
  return (
    <div className="grid">
      {items.map((r, i) => (
        <Card r={r} key={r.id} eager={i < 3} />
      ))}
    </div>
  );
}
export function Browse() {
  const { link, paths } = useSite();
  return (
    <a className="textlink" href={link("recettes")}>
      {paths.recettes} <ArrowRight size={20} />
    </a>
  );
}
export function Counter({
  value,
  min = 1,
  max = 100,
  step = 1,
  change,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  change: (n: number) => void;
  label: string;
}) {
  const { t } = useSite();
  return (
    <div className="counter">
      <button
        type="button"
        aria-label={t("Diminuer", "Decrease")}
        disabled={value <= min}
        onClick={() => change(value - step)}
      >
        <Minus size={18} />
      </button>
      <span aria-live="polite">{label}</span>
      <button
        type="button"
        aria-label={t("Augmenter", "Increase")}
        disabled={value >= max}
        onClick={() => change(value + step)}
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
export function Empty({
  children,
  heading,
}: {
  children: React.ReactNode;
  heading?: string;
}) {
  const { t } = useSite();
  return (
    <div className="empty" role="status">
      <img width="66" height="66" alt="" src={base + "images/brand/oeuf.svg"} />
      <h2>{heading ?? t("Aucune recette trouvée", "No recipes found")}</h2>
      {children}
    </div>
  );
}
