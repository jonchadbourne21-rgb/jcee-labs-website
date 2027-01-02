import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const chromium = process.env.CHROMIUM_BIN || "chromium";
const outputDir = path.resolve("artifacts/enterprise-visual-review");

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function openPort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") return reject(new Error("No local port"));
      server.close(error => (error ? reject(error) : resolve(address.port)));
    });
  });
}

async function waitForUrl(url, label, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await wait(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode) return Promise.resolve();
  return new Promise(resolve => {
    const timer = setTimeout(() => child.kill("SIGKILL"), 2000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

async function connect(debugPort) {
  await waitForUrl(`http://127.0.0.1:${debugPort}/json/list`, "Chromium CDP");
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const target = targets.find(item => item.type === "page") ?? targets[0];
  if (!target?.webSocketDebuggerUrl) throw new Error("No CDP page target");

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    const callback = pending.get(message.id);
    if (callback) {
      pending.delete(message.id);
      callback(message);
    }
  });

  function send(method, params = {}) {
    const requestId = ++id;
    socket.send(JSON.stringify({ id: requestId, method, params }));
    return new Promise((resolve, reject) => {
      pending.set(requestId, response =>
        response.error ? reject(new Error(response.error.message)) : resolve(response.result)
      );
    });
  }

  await send("Page.enable");
  await send("Runtime.enable");
  return { send, close: () => socket.close() };
}

async function waitForApp(send) {
  for (let i = 0; i < 60; i += 1) {
    const result = await send("Runtime.evaluate", {
      returnByValue: true,
      expression: "({ready: document.readyState, text: document.querySelector('#root')?.textContent?.trim().length || 0})",
    });
    if (result.result.value.ready === "complete" && result.result.value.text > 200) return;
    await wait(100);
  }
  throw new Error("Application did not finish rendering");
}

async function waitForImage(send, url) {
  const urlLiteral = JSON.stringify(url);
  const result = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `new Promise((resolve, reject) => {
      const image = new Image();
      const timer = setTimeout(() => reject(new Error('Timed out loading visual asset')), 10000);
      image.onload = () => { clearTimeout(timer); resolve({width:image.naturalWidth,height:image.naturalHeight}); };
      image.onerror = () => { clearTimeout(timer); reject(new Error('Failed to load visual asset')); };
      image.src = ${urlLiteral};
    })`,
  });
  const dimensions = result.result.value;
  if (!dimensions?.width || !dimensions?.height) throw new Error(`Visual asset did not decode: ${url}`);
  return dimensions;
}

async function capture(send, baseUrl, spec) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: spec.width,
    height: spec.height,
    deviceScaleFactor: spec.mobile ? 3 : 1,
    mobile: Boolean(spec.mobile),
  });
  await send("Emulation.setTouchEmulationEnabled", {
    enabled: Boolean(spec.mobile),
    maxTouchPoints: spec.mobile ? 5 : 1,
  });

  await send("Page.navigate", { url: `${baseUrl}${spec.route}?visual-review=${Date.now()}` });
  await waitForApp(send);
  const assetDimensions = spec.assetUrl
    ? await waitForImage(send, new URL(spec.assetUrl, baseUrl).href)
    : null;

  const selectorLiteral = JSON.stringify(spec.selector);
  // Browser layout and route hydration can settle after document.readyState is
  // complete. Wait for the *actual* target viewport position, not a fixed delay.
  // All later geometry, surface and asset assertions remain unchanged.
  // The approved homepage header is taller; allow two pixels for scroll rounding.
  let positioned = false;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await send("Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const el = document.querySelector(${selectorLiteral});
        if (!el) throw new Error('Missing selector: ' + ${selectorLiteral});
        document.documentElement.style.scrollBehavior = 'auto';
        document.body.style.scrollBehavior = 'auto';
        const headerHeight = document.querySelector('.site-header,.landing-header')?.getBoundingClientRect().height || 0;
        const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
        window.scrollTo({top: Math.max(0, top), behavior: 'instant'});
      })()`,
    });
    await wait(125);
    const current = await send("Runtime.evaluate", {
      returnByValue: true,
      expression: `(() => {
        const el = document.querySelector(${selectorLiteral});
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {top: rect.top, bottom: rect.bottom, viewport: innerHeight, atBottom: window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2, headerHeight: document.querySelector('.site-header,.landing-header')?.getBoundingClientRect().height || 0};
      })()`,
    });
    const rect = current.result.value;
    if (rect && rect.bottom >= 180 && (rect.top <= rect.headerHeight + 18 || (rect.atBottom && rect.bottom <= rect.viewport + 1))) {
      positioned = true;
      break;
    }
  }
  if (!positioned) {
    throw new Error(`${spec.name}: target did not settle into the review viewport`);
  }

  const state = await send("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const el = document.querySelector(${selectorLiteral});
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const pseudo = getComputedStyle(el, '::before');
      return {
        viewport: [innerWidth, innerHeight],
        scrollY: window.scrollY,
        headerHeight: document.querySelector('.site-header,.landing-header')?.getBoundingClientRect().height || 0,
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        rect: {x: rect.x, y: rect.y, width: rect.width, height: rect.height},
        atBottom: window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
        backgroundImage: style.backgroundImage,
        pseudoBackgroundImage: pseudo.backgroundImage,
        pseudoBackgroundSize: pseudo.backgroundSize,
        pseudoBackgroundPosition: pseudo.backgroundPosition,
        pageBackground: getComputedStyle(document.querySelector('.landing-home,[data-workplace-page],main')).backgroundColor,
        imageSources: [...el.querySelectorAll('img')].map(image => image.currentSrc || image.src),
      };
    })()`,
  });

  const value = state.result.value;
  if (value.scrollWidth > value.clientWidth + 1 || value.bodyScrollWidth > value.clientWidth + 1) {
    throw new Error(`${spec.name}: horizontal overflow ${value.scrollWidth}/${value.bodyScrollWidth}/${value.clientWidth}`);
  }
  if (value.rect.width < Math.min(spec.width - 40, 300) || value.rect.height < (spec.minHeight ?? 300)) {
    throw new Error(`${spec.name}: target geometry is unexpectedly small ${JSON.stringify(value.rect)}`);
  }
  const bottom = value.rect.y + value.rect.height;
  if (bottom < 180 || (value.rect.y > value.headerHeight + 18 && !(value.atBottom && bottom <= value.viewport[1] + 1))) {
    throw new Error(`${spec.name}: target did not scroll into the review viewport ${JSON.stringify(value.rect)}`);
  }
  const expectedBackground = ['/', '/solutions', '/products', '/consultation'].includes(spec.route) ? 'rgb(255, 255, 255)' : 'rgb(8, 11, 18)';
  if (value.pageBackground !== expectedBackground) {
    throw new Error(`${spec.name}: expected ${expectedBackground}, received ${value.pageBackground}`);
  }
  if (spec.assetUrl && !value.imageSources.includes(new URL(spec.assetUrl, baseUrl).href)) {
    throw new Error(`${spec.name}: expected illustration is missing from the captured section`);
  }

  const screenshot = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
  });
  await writeFile(path.join(outputDir, spec.file), Buffer.from(screenshot.data, "base64"));
  return { name: spec.name, assetDimensions, ...value };
}

await mkdir(outputDir, { recursive: true });
const serverPort = await openPort();
const debugPort = await openPort();
const profileDir = path.join(os.tmpdir(), `jcee-enterprise-visual-${process.pid}`);

const server = spawn(process.execPath, ["dist/index.js"], {
  env: { ...process.env, NODE_ENV: "production", PORT: String(serverPort) },
  stdio: ["ignore", "pipe", "pipe"],
});
const browser = spawn(chromium, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profileDir}`,
  "about:blank",
], { stdio: ["ignore", "pipe", "pipe"] });

try {
  const baseUrl = `http://127.0.0.1:${serverPort}`;
  await waitForUrl(baseUrl, "production server");
  const { send, close } = await connect(debugPort);
  const specs = [
    // Capture the approved customer journey and retain the engineering review surfaces.
    { name: "Booking workspace desktop", route: "/", selector: "#workspace", width: 1440, height: 900, minHeight: 300, file: "booking-workspace-desktop.png" },
    { name: "Booking workspace iPhone", route: "/", selector: "#workspace", width: 390, height: 844, mobile: true, minHeight: 300, file: "booking-workspace-iphone.png" },
    { name: "Product demos desktop", route: "/products", selector: "#applications", width: 1440, height: 900, minHeight: 200, file: "product-demos-desktop.png" },
    { name: "Product demos iPhone", route: "/products", selector: "#applications", width: 390, height: 844, mobile: true, minHeight: 200, file: "product-demos-iphone.png" },
    { name: "Customer story desktop", route: "/", selector: "#story", width: 1440, height: 900, minHeight: 100, file: "customer-story-desktop.png" },
    { name: "Assurance desktop", route: "/assurance", selector: ".assurance-program", width: 1440, height: 900, file: "assurance-desktop.png" },
    { name: "Customer story iPhone", route: "/", selector: "#story", width: 390, height: 844, mobile: true, minHeight: 100, file: "customer-story-iphone.png" },
    { name: "Assurance iPhone", route: "/assurance", selector: ".assurance-program", width: 390, height: 844, mobile: true, file: "assurance-iphone.png" },
    { name: "Solutions index desktop", route: "/solutions", selector: "#workflows", width: 1440, height: 900, minHeight: 300, file: "solutions-index-desktop.png" },
    { name: "Solutions index iPhone", route: "/solutions", selector: "#workflows", width: 390, height: 844, mobile: true, minHeight: 300, file: "solutions-index-iphone.png" },
    { name: "Founder page desktop", route: "/founder", selector: ".editorial-masthead", width: 1440, height: 900, file: "founder-page-desktop.png" },
    { name: "Founder page iPhone", route: "/founder", selector: ".editorial-masthead", width: 390, height: 844, mobile: true, file: "founder-page-iphone.png" },
    { name: "Founder introduction desktop", route: "/founder", selector: ".founder-introduction", width: 1440, height: 900, file: "founder-introduction-desktop.png" },
    { name: "Founder introduction iPhone", route: "/founder", selector: ".founder-introduction", width: 390, height: 844, mobile: true, file: "founder-introduction-iphone.png" },
    { name: "Builds and experiments desktop", route: "/research", selector: "#builds-and-experiments", width: 1440, height: 900, file: "builds-experiments-desktop.png" },
    { name: "Builds and experiments iPhone", route: "/research", selector: "#builds-and-experiments", width: 390, height: 844, mobile: true, file: "builds-experiments-iphone.png" },
    { name: "Research directory desktop", route: "/research", selector: ".research-directory", width: 1440, height: 900, file: "research-directory-desktop.png" },
    { name: "Research directory iPhone", route: "/research", selector: ".research-directory", width: 390, height: 844, mobile: true, file: "research-directory-iphone.png" },
    { name: "Homepage call to action desktop", route: "/", selector: "#contact", width: 1440, height: 900, minHeight: 200, file: "homepage-close-desktop.png" },
    { name: "Homepage call to action iPhone", route: "/", selector: "#contact", width: 390, height: 844, mobile: true, minHeight: 200, file: "homepage-close-iphone.png" },
    { name: "Solutions desktop", route: "/solutions", selector: ".editorial-masthead", width: 1440, height: 900, file: "solutions-desktop.png" },
    { name: "Solutions iPhone", route: "/solutions", selector: ".editorial-masthead", width: 390, height: 844, mobile: true, file: "solutions-iphone.png" },
    { name: "Infrastructure service desktop", route: "/capabilities/infrastructure", selector: ".customer-hero", width: 1440, height: 900, file: "infrastructure-desktop.png" },
    { name: "Infrastructure service iPhone", route: "/capabilities/infrastructure", selector: ".customer-hero", width: 390, height: 844, mobile: true, file: "infrastructure-iphone.png" },
    { name: "Workflow inquiry desktop", route: "/consultation", selector: ".preview-consultation-entry", width: 1440, height: 900, file: "workflow-inquiry-desktop.png" },
    { name: "Workflow inquiry iPhone", route: "/consultation", selector: ".preview-consultation-entry", width: 390, height: 844, mobile: true, file: "workflow-inquiry-iphone.png" },
  ];
  const results = [];
  for (const spec of specs) results.push(await capture(send, baseUrl, spec));
  close();

  await writeFile(path.join(outputDir, "layout-manifest.json"), JSON.stringify(results, null, 2));
  console.log(`Enterprise visual capture passed: ${results.map(item => item.name).join(", ")}`);
} finally {
  await stop(browser);
  await stop(server);
  await rm(profileDir, { recursive: true, force: true });
}
