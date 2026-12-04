import fs from "node:fs";
import path from "node:path";
import { createServer, type Manifest } from "vite";
import react from "@vitejs/plugin-react";
import { applyPublicPageMetadata } from "../server/publicPageMetadata";
const root = path.resolve("dist/public");
const template = fs
  .readFileSync(path.join(root, "index.html"), "utf8")
  // Omit only unresolved development placeholders; configured analytics remain intact.
  .replace(
    /\s*<script\s+defer\s+src="%VITE_ANALYTICS_ENDPOINT%\/umami"[\s\S]*?<\/script>/g,
    ""
  );
const routes: string[] = JSON.parse(
  fs.readFileSync("client/src/content/publicRoutes.json", "utf8")
);
// Vite adds lazy CSS when a route is opened inside the app. Link the same
// assets in the standalone HTML so direct visits are styled before JavaScript.
const manifestPath = path.join(root, ".vite/manifest.json");
const manifest: Manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const styledPages: Record<string, string> = {
  "/": "Home",
  "/solutions": "SolutionsPage",
  "/technology": "TechnologyPage",
  "/consultation": "ConsultationPreview",
  "/registry": "PublicRegistry",
  "/research-evidence": "PublicRegistry",
  "/vow": "VowPage",
  "/qcs": "QcsPage",
  "/capabilities/assurance": "EditorialSite",
  "/capabilities/technology-validation": "EditorialSite",
};
function routeStyles(route: string) {
  const page = styledPages[route];
  if (!page) return "";
  const css = new Set<string>();
  const visited = new Set<string>();
  function collect(key: string) {
    if (visited.has(key)) return;
    visited.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Missing Vite manifest entry: ${key}`);
    chunk.imports?.forEach(collect);
    chunk.css?.forEach(file => css.add(file));
  }
  collect(`src/pages/${page}.tsx`);
  return [...css].filter(file => !template.includes(`/${file}"`))
    .map(file => `<link rel="stylesheet" crossorigin href="/${file}">`).join("\n");
}
const server = await createServer({
  ssr: { noExternal: ["streamdown", "katex"] },
  configFile: false,
  root: path.resolve("client"),
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve("client/src"),
      "@shared": path.resolve("shared"),
    },
  },
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { render } = await server.ssrLoadModule("/src/prerender.tsx");
  for (const route of routes) {
    const body = await render(route);
    if (!body.includes("<h1")) throw new Error(`Missing rendered H1: ${route}`);
    // These landing pages have deterministic first renders and can reuse the
    // existing DOM while their interactive route modules are downloading.
    const rootAttributes = ["/", "/solutions", "/technology"].includes(route)
      ? ` data-prerendered-path="${route}"` : "";
    const html = applyPublicPageMetadata(template, route)
      .replace("</head>", `${routeStyles(route)}</head>`).replace(
      '<div id="root"></div>',
      () => `<div id="root"${rootAttributes}>${body}</div>`
    );
    const directory = path.join(root, route.slice(1));
    fs.mkdirSync(directory, { recursive: true });
    const output = route === "/research-evidence"
      ? html.replace("</head>", '<meta http-equiv="refresh" content="0;url=/registry" /></head>')
      : html;
    fs.writeFileSync(path.join(directory, "index.html"), output);
  }
  const notFound = await render("/404");
  fs.writeFileSync(
    path.join(root, "404.html"),
    template
      .replace(
        '<div id="root"></div>',
        () => `<div id="root">${notFound}</div>`
      )
      .replace(
        'content="index,follow,max-image-preview:large"',
        'content="noindex,follow"'
      )
      .replace(
        /<title>[^<]*<\/title>/,
        "<title>Page not found | JCEE WorldLab</title>"
      )
  );
  console.log(
    `Prerendered ${routes.length} public routes with visible HTML content.`
  );
} finally {
  await server.close();
}
