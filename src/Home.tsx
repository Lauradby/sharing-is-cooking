import { useEffect, useRef, useState } from "react";
import { base, useSite, recipePath } from "./data";
import { Browse, Grid, Photo } from "./shared";
import type { Recipe } from "./schema";

function Sketches() {
  return (
    <div aria-hidden="true" className="sketches">
      <svg className="tomato" viewBox="0 0 100 90">
        <path d="M47 22C20 11 3 28 8 52c6 32 51 39 74 21 18-13 12-47-11-48q-7-1-13 3" />
        <path d="M48 26Q42 18 26 19q13 4 15 11-12 1-17 8 13-3 23-3l5 13q1-12 4-14 10 4 17 1-11-1-12-6 6-6 17-8-17-2-24 5 0-8 7-17l-5-3q-7 9-8 20ZM16 49q0 11 9 17m5 4 4 2" />
      </svg>
      <svg className="whisk" viewBox="0 0 120 148">
        <path d="M47 85Q54 60 59 34C68-5 123 12 109 46 99 68 66 76 54 90Zm2-1c9-22 26-79 49-64 25 14-27 47-46 67m0-1q23-56 46-66-2 15-40 59M46 83l11 9-37 47c-6 8-19-1-13-10Zm-4 8 8 7m-13-1 8 7m-30 27 3-3" />
      </svg>
      <svg className="herb" viewBox="0 0 105 130">
        <path d="M12 123Q50 84 80 21M39 91Q16 84 22 39q27 13 17 52Zm0-1q-2-18-10-31m13 29q25-24 52-17-22 31-52 17Zm4-2 30-7M59 60Q36 42 49 14q19 21 10 46Zm4-7Q92 36 99 8 65 13 63 53Zm-4 9q20-23 41-20Q88 62 59 62Z" />
      </svg>
      <svg className="rays" viewBox="0 0 65 55">
        <path d="M45 25 37 4M30 33 7 15M24 46 3 43" />
      </svg>
      <svg className="heart" viewBox="0 0 66 61">
        <path d="M28 52Q-4 27 12 11q12-10 19 15C59-15 79 31 28 52Z" />
      </svg>
      <svg className="shine" viewBox="0 0 80 80">
        <path d="M32 6q0 23-23 26 23-1 26 24 2-22 21-26Q34 27 32 6ZM61 46q0 11-12 15 13 0 14 13 0-11 12-15-12-1-14-13Z" />
      </svg>
    </div>
  );
}
function Snapshot({ r, side }: { r: Recipe; side: "left" | "right" }) {
  const { link, t } = useSite();
  const name =
    r.id === "pates-pesto-courgette"
      ? t("Viva la pasta !", "Viva la pasta!")
      : r.id === "cookies-chocolat"
        ? t("Cookies choco", "Choc chip cookies")
        : r.title;
  return (
    <a
      className={"snapshot " + side}
      href={link(recipePath(r))}
      aria-label={name === r.title ? name : name + " · " + r.title}
    >
      <Photo r={r} eager />
      <span>{name}</span>
    </a>
  );
}
function Cookbook() {
  const { link, recipes, t } = useSite();
  const [opening, set] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => {
    const reset = () => {
      clearTimeout(timer.current);
      set(false);
    };
    window.addEventListener("pageshow", reset);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("pageshow", reset);
    };
  }, []);
  function open(e: React.MouseEvent) {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    e.preventDefault();
    if (opening) return;
    set(true);
    timer.current = window.setTimeout(
      () => location.assign(link("recettes")),
      770,
    );
  }
  const left =
    recipes.find((r) => r.id === "pates-pesto-courgette") ||
    recipes.find((r) => r.id !== "cookies-chocolat");
  const right =
    recipes.find((r) => r.id === "cookies-chocolat") ||
    recipes.find((r) => r !== left);
  return (
    <section className={"scene paper" + (opening ? " opening" : "")}>
      <h1 className="sr">
        Sharing is Cooking, {t("le livre de recettes", "the cookbook")}
      </h1>
      <div className="tabletop">
        <Sketches />
        {left && <Snapshot r={left} side="left" />}
        {right && right !== left && <Snapshot r={right} side="right" />}
        <a className="open-book" href={link("recettes")} onClick={open}>
          <div className="book" aria-hidden="true">
            <div className="bookmark" />
            <div className="pages">
              <img src={base + "images/brand/oeuf.svg"} alt="" />
              {t("À table !", "Let’s eat!")}
            </div>
            <div className="cover">
              <div className="title-art">
                <img
                  alt=""
                  src={base + "images/brand/sharing-is-cooking.jpg"}
                />
              </div>
              <img
                className="pan"
                src={base + "images/brand/poele.svg"}
                alt=""
              />
              <div className="motto">Food for Friends</div>
            </div>
          </div>
          <span className="invitation">
            {t("Ouvrir le livre", "Open the book")}
            <svg aria-hidden="true" viewBox="0 0 64 48">
              <path d="M3 42 Q46 45 52 6 M40 15 L52 5 L59 18" />
            </svg>
          </span>
        </a>
      </div>
    </section>
  );
}
export function Home() {
  const { t, recipes } = useSite();
  return (
    <>
      <Cookbook />
      {!!recipes.length && (
        <section className="wrap latest">
          <div className="section-title">
            <h2>
              {t("Les dernières", "Latest")}{" "}
              <span className="ink">{t("recettes", "recipes")}</span>
            </h2>
            <Browse />
          </div>
          <Grid items={recipes.slice(0, 3)} />
        </section>
      )}
    </>
  );
}
