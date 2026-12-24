import { useState, useEffect } from "react";
import { ArrowRight, Clock3, Menu, X, Minus, Plus } from "lucide-react";
import type { Recipe } from "./schema";
import { base, instagram, link, recipePath, paths } from "./data";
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
  return (
    <a
      className="wordmark"
      href={link()}
      aria-label="Sharing is Cooking, accueil"
    >
      <img src={base + "images/brand/oeuf.svg"} width="45" height="45" alt="" />
      Sharing is Cooking
    </a>
  );
}
export function Header({ path }: { path: string }) {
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
          aria-label="Navigation principale"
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
export const cookText = (r: Recipe) =>
  r.cookMin === 0
    ? "Sans cuisson"
    : r.cookMin + (r.cookMax ? " à " + r.cookMax : "") + " min";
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
  return (
    <article className="card">
      <a href={link(recipePath(r))}>
        <div className="photo">
          <Photo r={r} eager={eager} />
        </div>
        <div className="meta">
          <span>{r.categories[0]}</span>
          {r.prepMin != null ? (
            <span>
              <Clock3 />
              Prépa. {r.prepMin} min
            </span>
          ) : r.cookMin != null ? (
            <span>
              <Clock3 />
              {!!r.cookMin && "Cuisson "}
              {cookText(r)}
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
  return (
    <a className="textlink" href={link("recettes")}>
      Toutes les recettes <ArrowRight size={20} />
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
  return (
    <div className="counter">
      <button
        type="button"
        aria-label="Diminuer"
        disabled={value <= min}
        onClick={() => change(value - step)}
      >
        <Minus size={18} />
      </button>
      <span aria-live="polite">{label}</span>
      <button
        type="button"
        aria-label="Augmenter"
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
  heading = "Aucune recette trouvée",
}: {
  children: React.ReactNode;
  heading?: string;
}) {
  return (
    <div className="empty" role="status">
      <img width="66" height="66" alt="" src={base + "images/brand/oeuf.svg"} />
      <h2>{heading}</h2>
      {children}
    </div>
  );
}
