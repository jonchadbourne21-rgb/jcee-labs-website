import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

const retiredRoutes = [
  "/team",
  "/faq",
  "/truerpm",
  "/nicheflo",
  "/flocraft",
  "/rooh",
  "/revel",
  "/sopforge",
  "/babodie",
  "/mirrored",
];

const sleep = milliseconds =>
  new Promise(resolve => setTimeout(resolve, milliseconds));

function findOpenPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        return reject(new Error("Could not allocate a local port"));
      }
      server.close(error => (error ? reject(error) : resolve(address.port)));
    });
  });
}

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
  const output = [];
  child.stdout.on("data", chunk => output.push(chunk.toString()));
  child.stderr.on("data", chunk => output.push(chunk.toString()));
  return { child, output };
}

function stop(child) {
  if (child.exitCode !== null || child.signalCode) return Promise.resolve();
  return new Promise(resolve => {
    const timeout = setTimeout(() => child.kill("SIGKILL"), 2_000);
    child.once("exit", () => {
      clearTimeout(timeout);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

async function removeProfileDirectory(directory) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      await rm(directory, { recursive: true, force: true });
      return;
    } catch (error) {
      if (attempt === 5) throw error;
      await sleep(150);
    }
  }
}

async function waitForUrl(url, description) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // The server is still starting.
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

async function connect(debugPort) {
  const endpoint = `http://127.0.0.1:${debugPort}/json/list`;
  await waitForUrl(endpoint, "headless browser");
  const targets = await (await fetch(endpoint)).json();
  const target = targets.find(item => item.type === "page") ?? targets[0];
  if (!target?.webSocketDebuggerUrl) {
    throw new Error("Headless browser did not expose a page target");
  }

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  const runtimeErrors = [];
  const networkFailures = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Network.responseReceived") {
      const { response, type } = message.params;
      if (
        response.url.startsWith("http://127.0.0.1:") &&
        ((response.status >= 400 && type !== "Document") ||
          response.url.includes("/api/"))
      ) {
        networkFailures.push(`${response.status} ${response.url}`);
      }
    }
    if (message.method === "Runtime.exceptionThrown") {
      runtimeErrors.push(message.params.exceptionDetails.text);
    }
    const callback = pending.get(message.id);
    if (callback) {
      pending.delete(message.id);
      callback(message);
    }
  });

  const send = (method, params = {}) => {
    const id = ++sequence;
    socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      pending.set(id, message =>
        message.error
          ? reject(new Error(message.error.message))
          : resolve(message.result)
      );
    });
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  return { send, runtimeErrors, networkFailures, close: () => socket.close() };
}

async function waitForApp(send, expectedUrl) {
  const normalizePath = value =>
    value.replace(/\/+$/, "").replace(/\/research-evidence$/, "/registry") ||
    "/";
  const expectedPath = normalizePath(new URL(expectedUrl).pathname);
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const response = await send("Runtime.evaluate", {
      returnByValue: true,
      expression:
        "({ path: location.pathname, clientReady: document.querySelector('#root')?.getAttribute('data-client-ready') === 'true', ready: document.readyState, textLength: document.querySelector('#root')?.textContent?.trim().length ?? 0 })",
    });
    if (
      normalizePath(response.result.value.path) === expectedPath &&
      response.result.value.clientReady &&
      response.result.value.ready === "complete" &&
      response.result.value.textLength > 100
    )
      return;
    await sleep(75);
  }
  throw new Error(`Application root did not finish rendering: ${expectedUrl}`);
}

async function navigate(send, baseUrl, route) {
  await send("Page.navigate", { url: `${baseUrl}${route}` });
  await waitForApp(send, `${baseUrl}${route}`);
}

async function readBody(send) {
  const response = await send("Runtime.evaluate", {
    returnByValue: true,
    expression: "document.body.innerText",
  });
  return response.result.value;
}

async function evaluate(send, expression) {
  const response = await send("Runtime.evaluate", {
    returnByValue: true,
    expression,
  });
  return response.result.value;
}

const projectRoot = process.cwd();
const staticMode = Object.hasOwn(process.env, "PAGES_BASE_PATH");
const prefix = staticMode ? process.env.PAGES_BASE_PATH : "";
const distEntry = path.join(
  projectRoot,
  staticMode ? "scripts/serve-pages-test.mjs" : "dist/index.js"
);
if (!existsSync(distEntry)) {
  throw new Error(
    "Missing dist/index.js. Run pnpm build before pnpm test:public-surface."
  );
}

const appPort = await findOpenPort();
const debugPort = await findOpenPort();
const profileDirectory = path.join(
  tmpdir(),
  `jcee-public-surface-${process.pid}`
);
const app = start("node", [distEntry], {
  cwd: projectRoot,
  env: { ...process.env, NODE_ENV: "production", PORT: String(appPort) },
});
const browser = start(process.env.CHROMIUM_BIN || "chromium", [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profileDirectory}`,
  "about:blank",
]);

let exitCode = 0;
try {
  const baseUrl = `http://127.0.0.1:${appPort}${prefix}`;
  await waitForUrl(
    `${baseUrl}/`,
    staticMode ? "static Pages server" : "production server"
  );
  const page = await connect(debugPort);
  await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await page.send("Page.bringToFront");
  const failures = [];

  // Sharing crawlers receive this HTML before any client-side effects run.
  const articleRoute = "/blog/a-confident-model-still-needs-permission";
  const articleResponse = await fetch(
    `${baseUrl}${articleRoute}?utm_source=release-check`
  );
  const articleHtml = await articleResponse.text();
  if (
    !articleResponse.ok ||
    !articleHtml.includes(
      "<title>A Confident Model Still Needs Permission — JCEE WorldLab</title>"
    ) ||
    !articleHtml.includes('property="og:type" content="article"') ||
    !articleHtml.includes(
      'property="article:published_time" content="2026-09-29T00:00:00Z"'
    )
  ) {
    failures.push("new article has missing server-rendered sharing metadata");
  }
  if (
    !staticMode &&
    (!articleHtml.includes(
      `rel="canonical" href="https://jceelabs.com${articleRoute}"`
    ) ||
      !articleHtml.includes(
        `property="og:url" content="https://jceelabs.com${articleRoute}"`
      ))
  ) {
    failures.push("new article canonical or Open Graph URL is incorrect");
  }
  const registryDownload = await fetch(
    `${baseUrl}/JCEE_WorldLab_Public_Registry_v1.6.md`
  );
  if (
    !registryDownload.ok ||
    !(await registryDownload.text()).startsWith(
      "# JCEE WorldLab Public Registry — Version 1.6"
    )
  ) {
    failures.push("current registry Markdown download is missing");
  }

  const founderResponse = await fetch(`${baseUrl}/founder`);
  const founderHtml = await founderResponse.text();
  const founderSchemaMatch = founderHtml.match(
    /<script id="public-schema" type="application\/ld\+json">([\s\S]*?)<\/script>/
  );
  const founderSchema = founderSchemaMatch
    ? JSON.parse(founderSchemaMatch[1])
    : null;
  if (
    !founderResponse.ok ||
    founderSchema?.["@type"] !== "ProfilePage" ||
    founderSchema?.mainEntity?.name !== "Jonathan Matthew Chadbourne" ||
    founderSchema?.mainEntity?.url !== "https://jceelabs.com/founder"
  ) {
    failures.push(
      "founder identity is missing from the HTML received by sharing crawlers"
    );
  }

  await navigate(page.send, baseUrl, "/");
  const homepageText = await readBody(page.send);
  if (!homepageText.includes("JCEE Assurance")) {
    failures.push("homepage is missing the JCEE Assurance section");
  }
  if (!/public registry/i.test(homepageText)) {
    failures.push("homepage is missing the Public Registry section");
  }
  if (!homepageText.includes("Jonathan Matthew Chadbourne")) {
    failures.push("homepage is missing the named founder introduction");
  }
  if (homepageText.includes("MIRRORED")) {
    failures.push("homepage still exposes Mirrored");
  }

  const commercial = await evaluate(page.send, `({
    title: document.querySelector('h1')?.textContent,
    distributionLink: !!document.querySelector('.site-header a[href="${prefix}/solutions/distribution"]'),
    story: !!document.querySelector('#story'),
    inquiry: !!document.querySelector('a.customer-button[href="${prefix}/consultation?interest=evidence-engine"]')
  })`);
  if (!/Put AI to work\.\s*Stay in control\./.test(commercial.title ?? "") || commercial.distributionLink || !commercial.story || !commercial.inquiry)
    failures.push("Customer-led homepage contract failed: " + JSON.stringify(commercial));
  // The product second act must share the orbital-blue canvas and show
  // plainly illustrative authority/effect/evidence receipt content.
  const productOverview = await evaluate(page.send, `(() => {
    const panel = document.querySelector('#product-overview');
    const heading = document.querySelector('#product-overview-title');
    const story = document.querySelector('#story');
    const primary = panel?.querySelector('a.wl-product-primary');
    const offers = [...(panel?.querySelectorAll('.wl-product-offer') ?? [])];
    const receipt = panel?.querySelector('.wl-receipt');
    const waveCanvas = panel?.querySelector('canvas.wl-full-hex-field');
    // One hero: the product section leads and the story follows; no second orbital hero.
    const flow = panel && story
      ? !!(panel.compareDocumentPosition(story) & Node.DOCUMENT_POSITION_FOLLOWING)
        && !document.querySelector('#orbital-study')
      : false;
    return {
      flow,
      isLandingHeading: document.querySelector(".worldlab-home h1") === heading,
      skipTargetInProduct: panel?.contains(document.querySelector("#page-content")),
      heading: heading?.textContent?.replace(/\\s+/g, ' ').trim(),
      panelBackground: panel ? getComputedStyle(panel).backgroundColor : null,
      headingColor: heading ? getComputedStyle(heading).color : null,
      primaryBackground: primary ? getComputedStyle(primary).backgroundColor : null,
      primaryHref: primary?.getAttribute('href'),
      offers: offers.map(item => item.querySelector('h3')?.textContent),
      offerHeadingColors: offers.map(item => getComputedStyle(item.querySelector('h3')).color),
      receiptBackground: receipt ? getComputedStyle(receipt).backgroundColor : null,
      receiptPerspective: receipt ? getComputedStyle(receipt).transform : null,
      waveCanvasWidth: waveCanvas?.width ?? 0,
      waveCanvasHeight: waveCanvas?.height ?? 0,
      waveCanvasCover: waveCanvas && panel
        ? Math.abs(waveCanvas.getBoundingClientRect().width - panel.getBoundingClientRect().width) <= 4
          && Math.abs(waveCanvas.getBoundingClientRect().height - panel.getBoundingClientRect().height) <= 4
        : false,
      waveCanvasPointerEvents: waveCanvas ? getComputedStyle(waveCanvas).pointerEvents : null,
      waveCanvasOpacity: waveCanvas ? Number(getComputedStyle(waveCanvas).opacity) : 0,
      waveCanvasDisplay: waveCanvas ? getComputedStyle(waveCanvas).display : null,
      staticBinaryCount: panel?.querySelectorAll('.wl-binary-wave, .wl-binary-strings').length ?? -1,
      legacyOrbitalCount: panel?.querySelectorAll('.wl-product-orbit, .wl-product-node').length ?? -1,
      founderCopy: panel?.textContent?.includes('Assess a workflow. Build a solution. Partner on what comes next.')
        && !panel?.textContent?.includes("One platform we're building."),
      receiptTitle: receipt?.querySelector('.wl-receipt-top')?.textContent,
      receiptState: receipt?.querySelector('.rr-lanes')?.textContent?.replace(/\\s+/g, ' ').trim(),
      receiptExample: receipt?.getAttribute('data-demo') === 'illustrative'
        && receipt.textContent?.includes('NOT A LIVE RECEIPT'),
      scopeDisclosure: !!document.querySelector('#evidence')?.textContent?.includes('Integrations are tested for your workflow before production use.')
        && !!document.querySelector('#evidence a[href$="/registry"]')
    };
  })()`);
  if (
    !productOverview.flow ||
    !productOverview.isLandingHeading ||
    !productOverview.skipTargetInProduct ||
    !/Put AI to work\.\s*Stay in control\./.test(productOverview.heading ?? "") ||
    productOverview.panelBackground !== "rgb(8, 11, 18)" ||
    productOverview.headingColor !== "rgb(240, 245, 251)" ||
    productOverview.primaryBackground !== "rgb(106, 184, 255)" ||
    productOverview.primaryHref !== `${prefix}/consultation?interest=evidence-engine` ||
    !productOverview.offers?.includes("Workflow Assurance assessment") ||
    !productOverview.offers?.includes("Build around your business") ||
    !productOverview.offers?.includes("Build the next step together") ||
    !productOverview.offerHeadingColors?.every(color => color === "rgb(240, 245, 251)") ||
    !productOverview.receiptTitle?.includes("AI ACTION RECEIPT") ||
    productOverview.waveCanvasWidth < 100 ||
    productOverview.waveCanvasHeight < 200 ||
    !productOverview.waveCanvasCover ||
    productOverview.waveCanvasPointerEvents !== "none" ||
    productOverview.waveCanvasOpacity < 0.75 ||
    productOverview.waveCanvasDisplay !== "block" ||
    productOverview.staticBinaryCount !== 0 ||
    productOverview.legacyOrbitalCount !== 0 ||
    !productOverview.founderCopy ||
    !productOverview.receiptState?.includes("Two orders in the ERP") ||
    !productOverview.receiptState?.includes("One order, confirmed") ||
    !productOverview.receiptExample ||
    !productOverview.scopeDisclosure
  ) failures.push("Homepage product section failed: " + JSON.stringify(productOverview));

  // Verify that the August 18-style glyph field actually changes pixels at runtime.
  // A reduced-motion browser should render a stable still instead.
  await evaluate(page.send, "document.querySelector('#product-overview').scrollIntoView({block:'center'})");
  await sleep(260);
  const waveSignature = async () => evaluate(page.send, `(() => {
    const canvas = document.querySelector('canvas.wl-full-hex-field');
    if (!canvas || canvas.width < 100 || canvas.height < 200) return null;
    const ctx = canvas.getContext('2d');
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let checksum = 2166136261, active = 0;
    for (let i = 0; i < rgba.length; i += 32) {
      const alpha = rgba[i + 3] ?? 0;
      active += alpha > 0 ? 1 : 0;
      checksum = Math.imul(checksum ^ alpha, 16777619) >>> 0;
    }
    return { checksum, active };
  })()`);
  const waveStart = await waveSignature();
  await sleep(580);
  const waveEnd = await waveSignature();
  const reducedMotion = await evaluate(page.send, "matchMedia('(prefers-reduced-motion: reduce)').matches");
  const waveMeta = await evaluate(page.send, `(() => {
    const section = document.querySelector("#product-overview");
    const canvas = section?.querySelector("canvas.wl-full-hex-field");
    const wrapper = section?.querySelector(".wl-hex-background");
    const rect = node => { const r = node?.getBoundingClientRect(); return r ? { width: r.width, height: r.height, top: r.top, bottom: r.bottom } : null; };
    return { visibility: document.visibilityState, focus: document.hasFocus(),
      section: rect(section), wrapper: rect(wrapper), canvas: rect(canvas),
      canvasDisplay: canvas ? getComputedStyle(canvas).display : null };
  })()`);
  if (!waveStart || !waveEnd || waveStart.active < 30 ||
    (!reducedMotion && waveStart.checksum === waveEnd.checksum) ||
    (reducedMotion && waveStart.checksum !== waveEnd.checksum)) {
    failures.push("Animated hex-wave field playback/reduced-motion contract failed: " + JSON.stringify({ waveStart, waveEnd, reducedMotion, waveMeta }));
  }

  // Interactive upgrade browser contract: no simulated status is production telemetry.
  const interactive = await evaluate(page.send, `(() => {
    const lab = document.querySelector('.wl-receipt-lab');
    const bento = [...document.querySelectorAll('#fit .wl-bento-tile')];
    const story = document.querySelector('.wl-scroll-story');
    return {
      orbitalScene: !!document.querySelector('.wl-orbit-webgl, .wl-orbit-mount, #orbital-study'),
      lab: !!lab,
      labTrigger: !!lab?.querySelector('.wl-receipt-lab-controls button'),
      bento: bento.length,
      noBentoStatusChrome: bento.length === 3 && bento.every(tile => !tile.querySelector('.wl-bento-signal, .wl-bento-disclosure')),
      scrollStory: !!story,
      accessibleNav: JSON.stringify([...document.querySelectorAll('.desktop-nav a')].map(a => [a.textContent.trim(),a.getAttribute('href')?.replace(/^\\/jcee-labs-website(?=\\/)/,'')])) === JSON.stringify([['Products','/products'],['Industry Solutions','/solutions'],['Engineering Services','/services'],['Our Work','/work'],['Research','/research'],['Company','/company']])
    };
  })()`);
  if (
    interactive.orbitalScene ||
    interactive.lab ||
    interactive.labTrigger ||
    interactive.bento !== 3 ||
    !interactive.noBentoStatusChrome ||
    interactive.scrollStory ||
    !interactive.accessibleNav
  ) failures.push("Interactive homepage upgrade contract failed: " + JSON.stringify(interactive));

  const navBefore = await evaluate(page.send, "document.querySelector('.desktop-nav a')?.textContent");
  await evaluate(page.send, "document.querySelector('.desktop-nav a')?.dispatchEvent(new MouseEvent('mouseover', {bubbles:true}))");
  await sleep(120);
  const navAfter = await evaluate(page.send, "document.querySelector('.desktop-nav a')?.textContent");
  if (navBefore !== navAfter) failures.push("Navigation words changed during hover");
  const footer = await evaluate(
    page.send,
    `(() => {
    const footer = document.querySelector('.brand-footer');
    const links = [...(footer?.querySelectorAll('a') ?? [])].map(link => ({
      href: link.getAttribute('href'),
      text: link.textContent?.trim(),
    }));
    return { present: Boolean(footer), links };
  })()`
  );

  const requiredFooterLinks = [
    ["/founder", "Meet the founder"],
    ["/privacy", "Privacy"],
    ["/terms", "Terms"],
    ["/registry", "Public Registry"],
    ["/assurance", "JCEE Assurance"],
    ["/partners", "Partner with JCEE WorldLab"],
    ["/partners/enterprise", "Enterprise pathway"],
    ["/partners/research", "Research pathway"],
  ];
  if (!footer.present) failures.push("shared footer is missing from homepage");
  for (const [href, text] of requiredFooterLinks) {
    if (
      !footer.links.some(
        link => link.href === `${prefix}${href}` && link.text === text
      )
    ) {
      failures.push(`footer is missing ${text} link (${href})`);
    }
  }

  if (staticMode) {
    const manifestResponse = await fetch(`${baseUrl}/deployment.json`);
    if (!manifestResponse.ok)
      throw new Error("Missing static deployment manifest");
    const manifest = await manifestResponse.json();
    for (const route of manifest.publicRoutes) {
      const response = await fetch(`${baseUrl}${route}`);
      if (response.status !== 200)
        failures.push(
          `Static public route returned ${response.status}: ${route}`
        );
    }
    // The approved commercial homepage contract is checked above in both server modes.
    for (const name of [
      "01-signature-hero-exposed.webp",
      "01-signature-hero-exposed-mobile.webp",
      "02-vow-receipt.webp",
      "03-qcs-causal-rail.webp",
    ]) {
      const response = await fetch(`${baseUrl}/visuals/${name}`);
      if (
        !response.ok ||
        !response.headers.get("content-type")?.startsWith("image/")
      ) {
        failures.push(`Static image is missing: ${name}`);
      }
    }
  }

  for (const route of retiredRoutes) {
    const retiredResponse = await fetch(`${baseUrl}${route}`);
    if (retiredResponse.status !== 404) {
      failures.push(
        `Retired ${staticMode ? "static " : ""}route did not return HTTP 404: ${route}`
      );
    }
    const text = await retiredResponse.text();
    if (
      !text.includes("404 / UNKNOWN STATE") ||
      !text.includes("is not in evidence")
    ) {
      failures.push(`retired route does not render the JCEE 404: ${route}`);
    }
  }

  for (const [route, expectedHeading] of [
    ["/privacy", "Privacy Policy"],
    ["/terms", "Terms of Service"],
    ["/registry", "results, boundaries, and status"],
    ["/assurance", "The JCEE Assurance Method"],
    ["/charter", "Hypotheses may"],
    ["/partners", "Choose the boundary"],
    ["/partners/enterprise", "Make high-impact software"],
    ["/partners/research", "Put the claim where"],
  ]) {
    await navigate(page.send, baseUrl, route);
    if (!(await readBody(page.send)).includes(expectedHeading)) {
      failures.push(
        `${route} does not render expected text: ${expectedHeading}`
      );
    }
  }


  // The two MagicPath components are separate browser-only public exhibits.
  // Exercise interaction, not merely their source signatures or rendered HTML.
  await navigate(page.send, baseUrl, "/experiences/signal-forge");
  const forgeReady = await evaluate(page.send, `({
    sceneButtons: document.querySelectorAll('.sf-sequence button').length,
    title: document.querySelector('#sf-title')?.textContent,
    boundary: document.querySelector('.experience-gateway')?.textContent,
    canvas: !!document.querySelector('.sf-canvas')
  })`);
  if (forgeReady.sceneButtons !== 4 || !forgeReady.title?.includes("Every action") ||
      !forgeReady.boundary?.includes("Fictional data") || !forgeReady.canvas) {
    failures.push("Signal Forge initial browser interface invalid: " + JSON.stringify(forgeReady));
  }
  // The website lead and Signal Forge use the same blue action identity.
  const forgePalette = await evaluate(page.send, `(() => {
    const app = document.querySelector('.sf-app');
    const button = document.querySelector('.sf-primary');
    const accent = document.querySelector('.sf-hero h1 em');
    if (!app || !button || !accent) return null;
    const computed = element => getComputedStyle(element);
    return {
      background: computed(app).backgroundColor,
      accent: computed(app).getPropertyValue('--sf-accent').trim(),
      button: computed(button).backgroundColor,
      buttonText: computed(button).color,
      headlineAccent: computed(accent).color
    };
  })()`);
  if (!forgePalette ||
      forgePalette.background !== "rgb(8, 11, 18)" ||
      forgePalette.accent.toLowerCase() !== "#6ab8ff" ||
      forgePalette.button !== "rgb(106, 184, 255)" ||
      forgePalette.buttonText !== "rgb(7, 24, 39)" ||
      forgePalette.headlineAccent !== "rgb(106, 184, 255)") {
    failures.push("Signal Forge is not using WorldLab orbital-blue brand colors: " + JSON.stringify(forgePalette));
  }
  await evaluate(page.send, "document.querySelector('.sf-hero-actions .sf-primary')?.click()");
  let timedOut = false;
  for (let step = 0; step < 55; step += 1) {
    timedOut = await evaluate(page.send, "document.querySelector('#sf-title')?.textContent?.includes('No response.')");
    if (timedOut) break;
    await sleep(100);
  }
  if (!timedOut) failures.push("Signal Forge timed-out scene did not appear");
  await evaluate(page.send, "document.querySelector('.sf-choice.safe')?.click()");
  let observed = false;
  for (let step = 0; step < 50; step += 1) {
    observed = await evaluate(page.send, "document.querySelector('.sf-outcome strong')?.textContent?.includes('No repeat dispatch')");
    if (observed) break;
    await sleep(100);
  }
  if (!observed) failures.push("Signal Forge safe state inspection did not resolve to no repeat dispatch");
  await evaluate(page.send, "document.querySelector('.sf-choice.risk')?.click()");
  const blindRetry = await evaluate(page.send,
    "document.querySelector('.sf-outcome strong')?.textContent?.includes('blind retry risks a duplicate')");
  if (!blindRetry) failures.push("Signal Forge unsafe illustrative branch missing");

  await navigate(page.send, baseUrl, "/experiences/evidence-engine");
  const evidenceReady = await evaluate(page.send, `({
    heading: document.querySelector('h1')?.textContent,
    records: document.querySelectorAll('.je-record-row').length,
    initialStatus: document.querySelector('.je-record-row.selected .je-status')?.textContent,
    boundary: document.querySelector('.experience-gateway')?.textContent
  })`);
  if (evidenceReady.heading !== "Know what happened." || evidenceReady.records !== 4 ||
      !evidenceReady.initialStatus?.includes("Uncertain") || !evidenceReady.boundary?.includes("Fictional records")) {
    failures.push("Evidence Engine initial browser interface invalid: " + JSON.stringify(evidenceReady));
  }
  const evidenceSidebar = await evaluate(page.send, `(() => {
    const nav = document.querySelector('.je-sidebar nav[aria-label="Workspace navigation"]');
    const sidebar = document.querySelector('.je-sidebar');
    const items = [...(nav?.querySelectorAll('.je-nav-item') || [])].map(x => x.getBoundingClientRect());
    const area = sidebar?.getBoundingClientRect();
    return {
      rows: items.length,
      direction: nav ? getComputedStyle(nav).flexDirection : '',
      stacked: items.every((r,i) => i === 0 || r.top >= items[i-1].bottom - 1),
      bounded: !!area && items.every(r => r.left >= area.left - 1 && r.right <= area.right + 1)
    };
  })()`);
  if (evidenceSidebar.rows !== 3 || evidenceSidebar.direction !== "column" ||
      !evidenceSidebar.stacked || !evidenceSidebar.bounded) {
    failures.push("Evidence Engine workspace navigation is not vertically stacked in the sidebar: " + JSON.stringify(evidenceSidebar));
  }
  await evaluate(page.send, "document.querySelector('.je-feature-copy .je-button-primary')?.click()");
  let reconciled = false;
  for (let step = 0; step < 40; step += 1) {
    reconciled = await evaluate(page.send, `(() => {
      const status = document.querySelector('.je-record-row.selected .je-status')?.textContent;
      const note = document.querySelector('.je-announcement')?.textContent;
      return !!status?.includes("Observed") && !!note?.includes("No retry was sent");
    })()`);
    if (reconciled) break;
    await sleep(100);
  }
  if (!reconciled) failures.push("Evidence Engine browser-local reconciliation did not update observed status");
  await evaluate(page.send, "document.querySelectorAll('.je-filters button')[1]?.click()");
  const reviewRows = await evaluate(page.send, "document.querySelectorAll('.je-record-row').length");
  if (reviewRows !== 1) failures.push("Evidence Engine review filter does not reflect reconciled records");
  console.log("MagicPath exhibits exercised: Signal Forge four scenes, inspection/retry branch; Evidence Engine local reconciliation and filtering.");

  await navigate(page.send, baseUrl, "/research");
  const researchTopics = await evaluate(
    page.send,
    "[...document.querySelectorAll('.research-topic-row')].map(a => a.getAttribute('href'))"
  );
  for (const topic of [
    "publications",
    "programs",
    "measurement",
    "physical-experiments",
    "fields",
    "evidence-standards",
  ]) {
    if (!researchTopics.includes(`${prefix}/research/${topic}`))
      failures.push(
        `Research topic navigation is missing its delivery prefix: ${topic}`
      );
  }

  await navigate(page.send, baseUrl, "/assurance");
  const assuranceArchitectureColors = await evaluate(
    page.send,
    `(() => {
    const copy = document.querySelector('.assurance-architecture-grid article > div > p:last-child');
    const label = document.querySelector('.assurance-architecture-grid article > div > p:first-child');
    const contrast = element => {
      if (!element) return 0;
      const rgb = value => value.match(/[\\d.]+/g).slice(0, 3).map(Number);
      const luminance = channels => channels.map(value => value / 255)
        .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      let parent = element;
      while (parent && getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)') parent = parent.parentElement;
      const foreground = luminance(rgb(getComputedStyle(element).color));
      const background = luminance(rgb(parent ? getComputedStyle(parent).backgroundColor : 'rgb(8, 11, 18)'));
      return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
    };
    return {
      copy: copy ? getComputedStyle(copy).color : null,
      label: label ? getComputedStyle(label).color : null,
      copyContrast: contrast(copy),
      labelContrast: contrast(label),
      labelTransition: label ? getComputedStyle(label).transitionProperty : null,
    };
  })()`
  );
  if (assuranceArchitectureColors.copy !== "rgb(168, 183, 200)") {
    failures.push(
      `Assurance architecture copy does not use the shared orbital-blue theme muted ink: ${assuranceArchitectureColors.copy}`
    );
  }
  if (assuranceArchitectureColors.label !== "rgb(106, 184, 255)") {
    failures.push(
      `Assurance architecture label has unexpected color: ${assuranceArchitectureColors.label}`
    );
  }
  if (assuranceArchitectureColors.copyContrast < 4.5 || assuranceArchitectureColors.labelContrast < 4.5) {
    failures.push(`Assurance architecture text needs at least 4.5:1 contrast: ${JSON.stringify(assuranceArchitectureColors)}`);
  }
  if (
    !assuranceArchitectureColors.labelTransition?.includes("color") ||
    !assuranceArchitectureColors.labelTransition?.includes("transform")
  ) {
    failures.push(
      `Assurance architecture label is missing its subtle hover transition: ${assuranceArchitectureColors.labelTransition}`
    );
  }

  for (const [route, heading] of [
    ["/blog/what-is-an-evidence-boundary", "What Is an Evidence Boundary"],
    ["/blog/after-an-ai-says-done", "What Happens After an AI Says"],
    [
      "/blog/when-tested-components-work-together",
      "When Tested Components Work Together",
    ],
    [
      "/blog/restoring-a-backup-without-restoring-permission",
      "Restoring a Backup Without Restoring Permission",
    ],
    ["/blog/testing-the-evidence-pipeline", "Testing the Evidence Pipeline"],
    [
      "/blog/a-research-result-needs-a-boundary",
      "A Research Result Needs a Boundary",
    ],
    ["/research/bb84-communication", "Perfect Recovery and One-Message Bounds"],
    ["/operating-cloud", "A common foundation"],
    ["/blog/the-work-nobody-sees", "The Work Nobody Sees"],
    ["/research/crucible-composition-tax", "testing the cost of composition"],
    [articleRoute, "A Confident Model Still Needs Permission"],
    ["/solutions/distribution", "JCEE Distribution: order review"],
    ["/technology", "Permission, action, and a record you can review"],
    ["/technology/engineering-log", "Engineering log"],
    ["/solutions", "Make your systems work together."],
    ["/capabilities/infrastructure", "One workflow."],
    ["/research", "Explore what we’re building"],
    ["/research/publications", "Reports & publications"],
    ["/research/programs", "Research programs"],
    ["/research/measurement", "Measurement & numerical assurance"],
    ["/research/physical-experiments", "Physical experiments"],
    ["/research/evidence-standards", "Evidence standards"],
    ["/research/fields", "25 fields. One unifying research question"],
    ["/resources", "Articles and guides to accountable AI-assisted operations"],
    ["/company", "Built for accountable operations."],
    ["/founder", "Jonathan Matthew Chadbourne"],
    ["/blog/start-with-the-workflow", "Start with the workflow"],
    ["/blog/distribution-first-dry-run", "the first order-integrity dry run"],
    [
      "/research/qcs-frozen-specification-reproduction",
      "reproducing a frozen specification",
    ],
    ["/research/crucible-semantic-kernel", "conventional parity"],
  ]) {
    await navigate(page.send, baseUrl, route);
    if (!(await readBody(page.send)).includes(heading))
      failures.push(`${route}: missing publication or page`);
    const metadata = await evaluate(
      page.send,
      `({
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      openGraphUrl: document.querySelector('meta[property="og:url"]')?.getAttribute('content'),
    })`
    );
    const expectedCanonical = `https://jceelabs.com${route}`;
    if (
      metadata.canonical !== expectedCanonical ||
      metadata.openGraphUrl !== expectedCanonical
    ) {
      failures.push(
        `${route}: rendered canonical or Open Graph URL includes a hosting prefix or wrong route`
      );
    }
  }
  for (const asset of [
    "publications/after-an-ai-says-done.md",
    "publications/when-a-timeout-is-not-a-failure.md",
    "publications/when-tested-components-work-together.md",
    "publications/when-tested-components-work-together.txt",
    "publications/restoring-a-backup-without-restoring-permission.md",
    "publications/restoring-a-backup-without-restoring-permission.txt",
    "publications/testing-the-evidence-pipeline.md",
    "publications/testing-the-evidence-pipeline.txt",
    "JCEE_INFRA_Software_Qualification_2026-10-19.md",
    "JCEE_Labs_Public_Registry_v1.3.md",
    "JCEE_Labs_Public_Registry_v1.4.md",
    "JCEE_WorldLab_Public_Registry_v1.5.md",
    "JCEE_WorldLab_Public_Registry_v1.6.md",
    "publications/recovery-with-current-permission.md",
    "publications/receipts-that-can-be-checked.md",
    "publications/what-native-comparisons-teach-us.md",
    "publications/ibm-measurements-and-models.md",
    "publications/after-an-ai-says-done.txt",
    "publications/a-research-result-needs-a-boundary.md",
    "publications/a-research-result-needs-a-boundary.txt",
    "publications/the-work-nobody-sees.md",
    "publications/crucible-composition-tax.md",
    "JCEE_Labs_Public_Registry_v1.2.md",
    "publications/start-with-the-workflow.md",
    "publications/distribution-first-dry-run.md",
    "publications/qcs-frozen-specification-reproduction.md",
    "publications/crucible-semantic-kernel.md",
  ]) {
    const response = await fetch(`${baseUrl}/${asset}`);
    const text = await response.text();
    if (!response.ok || !text.startsWith("# "))
      failures.push(`${asset}: missing Markdown publication`);
  }
  await navigate(page.send, baseUrl, "/resources");
  const paperResponse = await fetch(
    `${baseUrl}/research/bb84-communication/BB84_Public_Release_v0.4-P2.pdf`
  );
  const paperBytes = Buffer.from(await paperResponse.arrayBuffer());
  if (
    !paperResponse.ok ||
    createHash("sha256").update(paperBytes).digest("hex") !==
      "63e3a02f11cce223d4ff803f136baace51ee5839b04d0b04abec737910b4da20"
  )
    failures.push("Released BB84 P2 PDF missing or modified");
  await evaluate(
    page.send,
    `(() => { [...document.querySelectorAll('.resource-filters button')].find(b=>b.textContent === 'Engineering blog')?.click(); })()`
  );
  await sleep(100);
  const filtered = await evaluate(
    page.send,
    `({ count:document.querySelectorAll('.resource-card').length, text:[...document.querySelectorAll('.resource-card')].map(card => card.textContent).join(' ') })`
  );
  if (
    filtered.count !== 10 ||
    !filtered.text.includes("order-integrity") ||
    !filtered.text.includes("What Is an Evidence Boundary") ||
    !filtered.text.includes("What Happens After an AI Says") ||
    !filtered.text.includes("When a Timeout Is Not a Failure") ||
    !filtered.text.includes("When Tested Components Work Together") ||
    !filtered.text.includes(
      "Restoring a Backup Without Restoring Permission"
    ) ||
    !filtered.text.includes("Testing the Evidence Pipeline") ||
    !filtered.text.includes("Recovering Work Without Losing the Permission Boundary") ||
    !filtered.text.includes("Receipts That Can Be Checked") ||
    !filtered.text.includes("What Native Comparisons Teach Us")
  )
    failures.push("Resource filter did not show the engineering articles");

  for (const [label, count] of [
    ["From the Founder", 1],
    ["Research", 5],
  ]) {
    await evaluate(
      page.send,
      `(() => { [...document.querySelectorAll('.resource-filters button')].find(b=>b.textContent === '${label}')?.click(); })()`
    );
    await sleep(100);
    const cards = await evaluate(
      page.send,
      `({ count:document.querySelectorAll('.resource-card').length, text:document.querySelector('.resource-grid')?.textContent })`
    );
    if (cards.count !== count) failures.push(`${label}: wrong category count`);
    if (label === "Research" && cards.text.includes("The Work Nobody Sees"))
      failures.push("Founder essay incorrectly classified as research");
    if (
      label === "Research" &&
      !cards.text.includes("Perfect Recovery and One-Message Bounds")
    )
      failures.push("Research filter is missing the BB84 paper");
    if (label === "Research" && !cards.text.includes("IBM Results, Models and Next Tests"))
      failures.push("Research filter is missing the November hardware/model update");
  }
  // Consultation form: it posts to /api/consultation. CI has no sending
  // service configured (503), so the page must fall back to a local email
  // draft addressed to sales@, and editing a field invalidates that draft.
  const waitForDraft = async expectText => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const text = await evaluate(page.send, "document.querySelector('.preview-draft-review')?.textContent || ''");
      if (text.includes(expectText)) return;
      await sleep(100);
    }
  };
  await navigate(page.send, baseUrl, "/consultation");
  // Browser evaluation returns before React's scheduled state commit. Wait for
  // the DOM transition, rather than treating the event dispatch as its receipt.
  await evaluate(page.send, `(() => {
    const form = document.querySelector('.preview-consult-form');
    const setField = (id, value) => {
      const el = document.getElementById(id);
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    setField('consult-name', 'Fixture Visitor');
    setField('consult-email', 'fixture@example.invalid');
    setField('consult-summary', 'Initial fixture workflow');
    form.requestSubmit();
  })()`);
  await waitForDraft('Initial fixture workflow');
  const consultationBefore = await evaluate(page.send,
    `({ ready: !!document.querySelector('.preview-draft-review'),
       preview: document.querySelector('.preview-draft-review')?.textContent || '' })`);
  if (!consultationBefore.ready || !consultationBefore.preview.includes('Initial fixture workflow') ||
      !consultationBefore.preview.includes('sales@jceelabs.com')) {
    failures.push('consultation did not fall back to a reviewable email draft for sales@: ' + JSON.stringify(consultationBefore));
  }
  await evaluate(page.send, `(() => {
    const el = document.getElementById('consult-summary');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, 'Revised fixture workflow');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(150);
  const consultationEdited = await evaluate(page.send,
    `({ staleReview: !!document.querySelector('.preview-draft-review') })`);
  if (consultationEdited.staleReview) failures.push('consultation kept a stale draft after editing');
  await evaluate(page.send,
    `document.querySelector('.preview-consult-form').requestSubmit()`);
  await waitForDraft('Revised fixture workflow');
  const consultationResubmitted = await evaluate(page.send, `(() => {
    const review = document.querySelector('.preview-draft-review');
    return { ready: !!review, updated: review?.textContent?.includes('Revised fixture workflow') || false,
      stale: review?.textContent?.includes('Initial fixture workflow') || false };
  })()`);
  if (!consultationResubmitted.ready || !consultationResubmitted.updated || consultationResubmitted.stale) {
    failures.push('consultation did not regenerate its draft from the current form');
  }

  // Intent-only navigation must update the same route and clear stale form state.
  // Other query parameters must preserve the visitor's in-progress request.
  const readConsultation = () => evaluate(page.send, `({
    title: document.querySelector('#consult-title')?.textContent || '',
    service: document.querySelector('#consult-service')?.value,
    name: document.querySelector('#consult-name')?.value,
    summary: document.querySelector('#consult-summary')?.value,
    draft: document.querySelector('.preview-draft-review')?.textContent || '',
    headerHref: document.querySelector('.header-contact')?.getAttribute('href')
  })`);
  const waitForIntent = async demo => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const state = await readConsultation();
      if (state.title.includes(demo ? 'See Evidence Engine.' : 'A real problem.')) return state;
      await sleep(100);
    }
    return readConsultation();
  };
  const checkFreshIntent = async (demo, label) => {
    const state = await waitForIntent(demo);
    if (!state.title.includes(demo ? 'See Evidence Engine.' : 'A real problem.') ||
        state.service !== (demo ? 'Evidence Engine demo' : '') || state.name || state.summary || state.draft ||
        state.headerHref !== `${prefix}/consultation?interest=evidence-engine`) {
      failures.push(`${label}: wrong intent or stale consultation fields: ${JSON.stringify(state)}`);
    }
  };
  await evaluate(page.send, `history.pushState(null, '', '${prefix}/consultation?interest=evidence-engine')`);
  await checkFreshIntent(true, 'query-only demo navigation');
  await evaluate(page.send, `(() => {
    const setField = (id, value) => {
      const el = document.getElementById(id);
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    setField('consult-name', 'Demo Fixture');
    setField('consult-email', 'demo@example.invalid');
    setField('consult-summary', 'Demo fixture workflow');
    document.querySelector('.preview-consult-form').requestSubmit();
  })()`);
  await waitForDraft('Demo fixture workflow');
  const demoDraft = await readConsultation();
  if (!demoDraft.draft.includes('[EVIDENCE ENGINE DEMO REQUEST]') ||
      !demoDraft.draft.includes('Service interest: Evidence Engine demo') ||
      !demoDraft.draft.includes('NOT SENT YET')) failures.push('demo intent missing from honest email fallback');
  await evaluate(page.send, `history.pushState(null, '', '${prefix}/consultation?interest=evidence-engine&utm_source=fixture')`);
  await sleep(150);
  const trackedDraft = await readConsultation();
  if (trackedDraft.name !== 'Demo Fixture' || trackedDraft.summary !== 'Demo fixture workflow' ||
      trackedDraft.draft !== demoDraft.draft) failures.push('tracking-only query change discarded the request');

  await evaluate(page.send, `(() => {
    const select = document.querySelector('#consult-service');
    select.value = 'Custom workflow software and integration';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(150);
  if ((await readConsultation()).draft) failures.push('changing demo interest retained a stale draft');
  await evaluate(page.send, `document.querySelector('.preview-consult-form').requestSubmit()`);
  await waitForDraft('Custom workflow software and integration');
  const overrideDraft = await readConsultation();
  if (!overrideDraft.draft.includes('[FREE CONSULTATION REQUEST]') ||
      overrideDraft.draft.includes('[EVIDENCE ENGINE DEMO REQUEST]')) failures.push('visitor service override was not respected');

  await evaluate(page.send, `history.pushState(null, '', '${prefix}/consultation?interest=unrecognized')`);
  await checkFreshIntent(false, 'unrecognized interest');
  await evaluate(page.send, 'history.back()');
  await checkFreshIntent(true, 'Back to demo intent');
  await evaluate(page.send, 'history.forward()');
  await checkFreshIntent(false, 'Forward to general intent');
  await navigate(page.send, baseUrl, '/consultation?interest=evidence-engine');
  await checkFreshIntent(true, 'direct demo request link');
  console.log('Consultation intent checked: demo preselection and fallback, visitor override, tracking preservation, Back/Forward reset, and direct link.');

  await navigate(page.send, baseUrl, "/terms");
  const termsText = await readBody(page.send);
  if (termsText.toUpperCase().includes("MIRRORED")) {
    failures.push("Terms still expose the retired Mirrored product");
  }
  for (const requiredTermsSurface of [
    "JCEE VOW",
    "QCS research program",
    "JCEE Assurance",
    "JCEE Public Registry",
    "JCEE Labs Charter",
  ]) {
    if (!termsText.includes(requiredTermsSurface)) {
      failures.push(
        `Terms are missing current public surface: ${requiredTermsSurface}`
      );
    }
  }

  await navigate(page.send, baseUrl, "/registry");
  const registryDownloadLink = await evaluate(
    page.send,
    `Boolean(document.querySelector('a[download][href="${prefix}/JCEE_Labs_Public_Registry_v1.0.md"]'))`
  );
  if (!registryDownloadLink) {
    failures.push("Public Registry page is missing its Markdown download link");
  }

  const registryInteractions = await evaluate(
    page.send,
    `(() => {
    const index = document.querySelector('.registry-entry-index');
    const label = document.querySelector('.registry-entry dt');
    const link = document.querySelector('.registry-entry a');
    link?.focus();
    const containsFocusRule = rules => [...rules].some(rule => {
      if (rule.cssText?.includes('.registry-entry a:focus-visible') && rule.cssText?.includes('outline')) return true;
      return rule.cssRules ? containsFocusRule(rule.cssRules) : false;
    });
    return {
      indexTransition: index ? getComputedStyle(index).transitionProperty : null,
      labelTransition: label ? getComputedStyle(label).transitionProperty : null,
      linkFocused: document.activeElement === link,
      focusRulePresent: [...document.styleSheets].some(sheet => {
        try { return containsFocusRule(sheet.cssRules); } catch { return false; }
      }),
    };
  })()`
  );
  if (
    !registryInteractions.indexTransition?.includes("color") ||
    !registryInteractions.indexTransition?.includes("transform")
  ) {
    failures.push(
      `Registry entry index is missing its subtle label transition: ${registryInteractions.indexTransition}`
    );
  }
  if (
    !registryInteractions.labelTransition?.includes("color") ||
    !registryInteractions.labelTransition?.includes("transform")
  ) {
    failures.push(
      `Registry evidence label is missing its subtle label transition: ${registryInteractions.labelTransition}`
    );
  }
  if (
    !registryInteractions.linkFocused ||
    !registryInteractions.focusRulePresent
  ) {
    failures.push(
      `Registry technical link is missing visible keyboard focus: ${JSON.stringify(registryInteractions)}`
    );
  }

  const registryResponse = await fetch(
    `${baseUrl}/JCEE_Labs_Public_Registry_v1.0.md`
  );
  const registryText = await registryResponse.text();
  if (
    !registryResponse.ok ||
    !registryResponse.headers.get("content-type")?.includes("text/markdown") ||
    !registryText.startsWith("# JCEE Labs Public Registry — Version 1.0")
  ) {
    failures.push("Public Registry Markdown endpoint is not valid");
  }

  await navigate(page.send, baseUrl, "/charter");
  const charterV11Link = await evaluate(
    page.send,
    `Boolean(document.querySelector('a[download][href="${prefix}/JCEE_Labs_Charter_v1.1.md"]'))`
  );
  if (!charterV11Link) {
    failures.push("Charter v1.1 page is missing the addendum download link");
  }

  const charterV11Response = await fetch(
    `${baseUrl}/JCEE_Labs_Charter_v1.1.md`
  );
  const charterV11Text = await charterV11Response.text();
  if (
    !charterV11Response.ok ||
    !charterV11Response.headers
      .get("content-type")
      ?.includes("text/markdown") ||
    !charterV11Text.startsWith("# The JCEE Labs Charter — Version 1.1")
  ) {
    failures.push("Charter v1.1 Markdown download endpoint is not valid");
  }

  await navigate(page.send, baseUrl, "/charter/archive/v1.0");
  const charterV10Link = await evaluate(
    page.send,
    `Boolean(document.querySelector('a[download][href="${prefix}/JCEE_Labs_Charter_v1.0.md"]'))`
  );
  if (!charterV10Link) {
    failures.push(
      "Preserved Charter v1.0 page is missing its Markdown download link"
    );
  }

  const charterV10Response = await fetch(
    `${baseUrl}/JCEE_Labs_Charter_v1.0.md`
  );
  const charterV10Text = await charterV10Response.text();
  if (
    !charterV10Response.ok ||
    !charterV10Response.headers
      .get("content-type")
      ?.includes("text/markdown") ||
    !charterV10Text.startsWith("# The JCEE Labs Charter")
  ) {
    failures.push("Preserved Charter v1.0 Markdown endpoint is not valid");
  }

  if (staticMode) {
    await navigate(page.send, baseUrl, "/research/jrp-000");
    // This request formerly escaped the project prefix and silently loaded 404 HTML.
    const paper = await fetch(
      `${baseUrl}/JRP-000_The_Evidence_Boundary_v1.0.md`
    );
    if (!paper.ok || !(await paper.text()).startsWith("#"))
      failures.push("Research paper download failed");
    let paperRendered = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      paperRendered = await evaluate(
        page.send,
        "Boolean(document.querySelector('.paper-markdown h2'))"
      );
      if (paperRendered) break;
      await sleep(100);
    }
    if (!paperRendered)
      failures.push(
        "Research paper body did not render from its static Markdown source"
      );
    if (page.networkFailures.length)
      failures.push(
        `Static resource/API failures: ${page.networkFailures.join("; ")}`
      );
    console.log(
      `Static Pages checks completed for ${prefix || "/"}: direct routes, local images, documents, and no application API.`
    );
  }

  // Signature visual: every masthead shows the hex-wave field (not a 3D render)
  // and it actually paints; every footer opens with the same field.
  const signatureFailures = [];
  for (const route of ["/solutions", "/technology", "/company", "/vow", "/capabilities/assurance"]) {
    await navigate(page.send, baseUrl, route);
    await sleep(700);
    const signature = await evaluate(page.send, `(() => {
      const panel = document.querySelector('.signature-panel');
      const canvas = panel?.querySelector('canvas.signature-field');
      let lit = 0;
      if (canvas && canvas.width > 50) {
        const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i = 3; i < d.length; i += 32) if (d[i] > 8) lit++;
      }
      const style = canvas ? getComputedStyle(canvas) : null;
      const r = panel?.getBoundingClientRect();
      return {
        panel: !!panel, lit, shown: !!style && style.display !== 'none' && Number(style.opacity) > 0.3,
        size: r ? [Math.round(r.width), Math.round(r.height)] : null,
        renders: [...document.images].filter(i => /worldlab-(technology|research|company)-v1/.test(i.src)).length,
        footerField: !!document.querySelector('.brand-footer .brand-footer-field canvas'),
      };
    })()`);
    if (!signature.panel || !signature.shown || signature.lit < 30 || signature.renders || !signature.footerField ||
      !signature.size || signature.size[0] < 200 || signature.size[1] < 120)
      signatureFailures.push(`${route} ${JSON.stringify(signature)}`);
  }
  if (signatureFailures.length) failures.push("Signature hex-wave panel failed: " + signatureFailures.join("; "));

  // Phones: the masthead panel collapses to a thin band so content comes first.
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const route of ["/solutions", "/resources", "/capabilities/assurance"]) {
    await navigate(page.send, baseUrl, route);
    await sleep(800);
    const band = await evaluate(page.send, `(() => {
      const panel = document.querySelector('.signature-panel');
      const canvas = panel?.querySelector('canvas');
      const r = panel?.getBoundingClientRect();
      let lit = 0;
      if (canvas && canvas.width > 50) {
        const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        for (let i = 3; i < d.length; i += 32) if (d[i] > 8) lit++;
      }
      return { h: r ? Math.round(r.height) : null, w: r ? Math.round(r.width) : null, lit,
        overflow: document.documentElement.scrollWidth > innerWidth + 1 };
    })()`);
    if (!band.h || band.h > 100 || band.lit < 10 || band.overflow) failures.push(`Phone signature band ${route}: ${JSON.stringify(band)}`);
  }
  await page.send("Emulation.clearDeviceMetricsOverride", {});


  // The commercial sample walkthrough has its own deterministic browser
  // acceptance. Exercise both static delivery prefixes as well as the app.
  const replayRoute="/experiences/order-intelligence";
  const replayCases=[
    ["lost_reply_committed","Observed","PASS","1",4,"TIMEOUT","AVAILABLE"],
    ["lost_reply_missing","Uncertain","MISSING ORDER","1",4,"TIMEOUT","AVAILABLE"],
    ["observer_unavailable","Uncertain","Not checked","1",4,"TIMEOUT","UNAVAILABLE"],
    ["field_mismatch","Held","FIELD MISMATCH","1",4,"ACKNOWLEDGED","AVAILABLE"],
    ["duplicate_order","Held","DUPLICATE ORDER","1",4,"TIMEOUT","AVAILABLE"],
    ["ppa","Observed","PASS","1",4,"ACKNOWLEDGED","AVAILABLE"],
    ["acknowledged","Observed","PASS","1",4,"ACKNOWLEDGED","AVAILABLE"],
    ["withdrawn","Held","Not checked","0",4,"NOT SENT","NOT CHECKED"],
    ["no_permission","Held","Not checked","0",2,"NOT SENT","NOT CHECKED"]
  ];
  let replayPasses=0;
  for(const width of [1440,390]){
    await page.send("Emulation.setDeviceMetricsOverride",{width,height:1000,deviceScaleFactor:1,mobile:width===390});
    await navigate(page.send,baseUrl,replayRoute);
    for(const mode of ["dark","light"]){
      if(await evaluate(page.send,"document.querySelector('.oi-replay').dataset.wdsTheme")!==mode){
        await evaluate(page.send,"document.querySelector('.oi-head button').click()");
        await sleep(100);
      }
      for(const [id,status,verdict,count,steps,reply,observation] of replayCases){
        await evaluate(page.send,"(()=>{const select=document.querySelector('#oi-scenario');select.value="+JSON.stringify(id)+";select.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.oi-controls button').click();})()");
        await sleep(60);
        for(let step=0;step<steps;step++){
          const exists=await evaluate(page.send,"(()=>{const b=document.querySelector('.oi-primary');if(!b||b.disabled)return false;b.click();return true})()");
          if(!exists)throw Error("Replay command missing: "+id+"/"+step);
          await sleep(60);
        }
        const result=await evaluate(page.send,`(()=>{
          const app=document.querySelector('.oi-replay');
          const raw=JSON.parse(app.querySelector('pre').textContent);
          const read=id=>document.getElementById(id).textContent.trim();
          const exportButton=[...app.querySelectorAll('button')].find(b=>b.textContent==="Download replay record");
          return {mode:app.dataset.wdsTheme,status:read('oi-status'),verdict:read('oi-verdict'),count:read('oi-dispatch'),reply:read('oi-response'),observation:read('oi-observation'),done:!app.querySelector('.oi-primary'),exportReady:!!exportButton&&!exportButton.disabled,raw,overflow:document.documentElement.scrollWidth>innerWidth+1,small:[...app.querySelectorAll('button,select')].some(e=>e.getBoundingClientRect().height<43.5)};
        })()`);
        if(result.mode!==mode||result.status!==status||result.verdict!==verdict||result.count!==count||result.reply!==reply||result.observation!==observation||!result.done||!result.exportReady||result.overflow||result.small||result.raw.scenario!==id||result.raw.kind!=="SOURCE_RESULT_REPLAY_NOT_EXECUTION_RECEIPT"||result.raw.externalEffects!==0||result.raw.automaticRetry!==false)
          failures.push("Order Intelligence replay "+width+"/"+mode+"/"+id+": "+JSON.stringify(result));
        else replayPasses++;
      }
    }
  }
  console.log("Order Intelligence replay: "+replayPasses+"/36 browser cases passed.");
  await page.send("Emulation.clearDeviceMetricsOverride", {});

  if (page.runtimeErrors.length) {
    failures.push(`runtime errors: ${page.runtimeErrors.join("; ")}`);
  }
  if (failures.length) throw new Error(failures.join("\n"));

  console.log(
    `Public surface gate passed: ${retiredRoutes.length} retired routes resolve to JCEE 404; ` +
      "JCEE Assurance, Public Registry, Charter v1.1, preserved Charter v1.0, Privacy, and current Terms are intact."
  );
  page.close();
} catch (error) {
  exitCode = 1;
  console.error(
    `Public surface gate failed: ${error instanceof Error ? error.message : String(error)}`
  );
  console.error(`Application output:\n${app.output.join("")}`);
} finally {
  await Promise.all([stop(app.child), stop(browser.child)]);
  await removeProfileDirectory(profileDirectory);
}

process.exitCode = exitCode;
