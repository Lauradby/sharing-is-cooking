import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/leckerli-one/latin.css";
import "./styles.css";
import "./responsive.css";
import { App } from "./App";
import { base, paths } from "./data";

const path = location.pathname
  .slice(base.length)
  .replace(/(index\.html|\/)$/, "")
  .replace(/\/$/, "");
const root = document.getElementById("root")!;
const app = <App path={path} />;
if (root.firstElementChild) hydrateRoot(root, app);
else {
  document.title =
    (paths[path] || "Page introuvable") + " · Sharing is Cooking";
  createRoot(root).render(app);
}
