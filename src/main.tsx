import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/leckerli-one/latin.css";
import "./styles.css";
import "./responsive.css";
import { App } from "./App";
import { base, sites } from "./data";

const route = location.pathname
  .slice(base.length)
  .replace(/(index\.html|\/)$/, "")
  .replace(/\/$/, "");
const lang = route === "en" || route.startsWith("en/") ? "en" : "fr";
const site = sites[lang];
const path = site.pageByRoute.get(route) ?? "404";
const root = document.getElementById("root")!;
const app = <App path={path} lang={lang} />;
if (root.firstElementChild && document.documentElement.lang === lang)
  hydrateRoot(root, app);
else {
  document.documentElement.lang = lang;
  document.title = (site.paths[path] || site.missing) + " · Sharing is Cooking";
  createRoot(root).render(app);
}
