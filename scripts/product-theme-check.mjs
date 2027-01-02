// Copyright (c) 2026 Jonathan Chadbourne.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  findOpenPort,
  start,
  stop,
  waitForUrl,
  connect,
  navigate,
  evaluate,
  sleep,
  removeProfileDirectory,
} from "./browser-test-helpers.mjs";

const tokens = JSON.parse(
  await readFile("design/worldlab.tokens.json", "utf8")
);
const output = path.resolve(
  process.env.WDS_CHECK_OUTPUT || "node_modules/.cache/worldlab-product-theme"
);
const route = "/experiences/evidence-engine";
const port = await findOpenPort(),
  debugPort = await findOpenPort();
const profile = path.join(os.tmpdir(), `worldlab-theme-${process.pid}`);
const server = start(process.execPath, ["dist/index.js"], {
  env: {
    ...process.env,
    PORT: String(port),
    NODE_ENV: "production",
    RESEND_API_KEY: "",
    CONSULTATION_FROM: "",
  },
});
const browser = start(process.env.CHROMIUM_BIN || "chromium", [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profile}`,
  "about:blank",
]);
const baseUrl = `http://127.0.0.1:${port}`;
const rows = [],
  scenarios = [];
let client, failure;
let storageBlockActive = false;
const managedStorageExceptions = [];

function ignoreManagedStorageException(details) {
  const [storage, caller] = details.stackTrace?.callFrames ?? [];
  if (
    !storageBlockActive ||
    details.exception?.description?.split("\n", 1)[0] !==
      "Error: storage blocked for theme check" ||
    storage?.functionName !== "Storage.getItem" ||
    caller?.url !== "https://manus-analytics.com/umami"
  ) {
    return false;
  }

  managedStorageExceptions.push({
    message: "Error: storage blocked for theme check",
    url: caller.url,
  });
  return true;
}
const rgb = hex =>
  `rgb(${hex
    .slice(1)
    .match(/../g)
    .map(part => parseInt(part, 16))
    .join(", ")})`;
const expected = (role, mode) =>
  rgb(tokens.colors.primitives[tokens.colors.semantic[role][mode]]);
const contrast = (foreground, background) => {
  const luminance = color =>
    color
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number)
      .map(value => {
        value /= 255;
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4;
      })
      .reduce(
        (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index],
        0
      );
  const values = [luminance(foreground), luminance(background)].sort(
    (a, b) => a - b
  );
  return (values[1] + 0.05) / (values[0] + 0.05);
};

const inspect = `(() => {
  const app = document.querySelector('.je-app');
  const style = selector => getComputedStyle(app.querySelector(selector));
  const visible = element => { const r = element.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const backgroundOf = element => {
    for (let node = element; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (!color.endsWith(', 0)') && color !== 'transparent') return color;
    }
    return getComputedStyle(app).backgroundColor;
  };
  const text = ['.je-subtitle','.je-workspace small','.je-nav-label','.je-feature-copy > small','.je-flow-node > small','.je-flow-note','.je-panel-heading > div > span','.je-mini-label','.je-record-name small','.je-record-state > small','.je-list-footer','.je-timeline li p','.je-detail-boundary','.je-search input'];
  const rect = element => { const r = element.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}; };
  return {
    theme: app.dataset.wdsTheme,
    colorScheme: getComputedStyle(app).colorScheme,
    canvas: getComputedStyle(app).backgroundColor,
    panel: style('.je-records-panel').backgroundColor,
    primaryText: style('.je-title-row h2').color,
    sectionText: style('.je-feature-copy h2 > span').color,
    modePressed: app.querySelector('.je-theme-toggle').getAttribute('aria-pressed'),
    globalTheme: document.documentElement.className,
    siteSurface: getComputedStyle(app.closest('.worldlab-experience-page')).backgroundColor,
    siteHeader: getComputedStyle(document.querySelector('.site-header')).backgroundColor,
    scrollWidth: document.documentElement.scrollWidth,
    viewport: innerWidth,
    button: {color:style('.je-button-primary').color,background:style('.je-button-primary').backgroundColor},
    statuses: ['uncertain','held','observed'].map(status => ({status,text:app.querySelector('.je-status-' + status)?.textContent.trim(),color:style('.je-status-' + status).color,background:style('.je-status-' + status).backgroundColor})),
    readableText: text.flatMap(selector => [...app.querySelectorAll(selector)].filter(visible).map(element => ({selector,text:element.textContent.slice(0,80),color:getComputedStyle(element).color,background:backgroundOf(element),size:parseFloat(getComputedStyle(element).fontSize)}))),
    smallControls: [...app.querySelectorAll('button,input,a.je-nav-item')].filter(visible).filter(element => rect(element).height < 43.5).map(element => ({text:element.textContent,rect:rect(element)})),
    toggle: rect(app.querySelector('.je-theme-toggle')),
    dataFont: style('.je-record-id').fontFamily,
    bodyFont: style('.je-subtitle').fontFamily,
    headingFont: style('.je-title-row h2').fontFamily,
    labels: app.textContent,
  };
})()`;

async function setMode(mode) {
  await evaluate(
    client.send,
    `localStorage.setItem('jcee-product-theme', ${JSON.stringify(mode)});`
  );
  await navigate(client.send, baseUrl, route);
  await client.send("Runtime.evaluate", {
    awaitPromise: true,
    expression: "document.fonts.ready",
  });
}

async function pressKey(key, code, keyCode) {
  await client.send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key,
    code,
    windowsVirtualKeyCode: keyCode,
    ...(key === "Enter" ? { text: "\r", unmodifiedText: "\r" } : {}),
  });
  await client.send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key,
    code,
    windowsVirtualKeyCode: keyCode,
  });
  await sleep(60);
}

try {
  await mkdir(output, { recursive: true });
  await waitForUrl(baseUrl, "product theme production build");
  client = await connect(debugPort, {
    ignoreRuntimeException: ignoreManagedStorageException,
  });
  await client.send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await client.send("Page.bringToFront");
  await navigate(client.send, baseUrl, route);
  await evaluate(client.send, "localStorage.removeItem('jcee-product-theme')");
  await navigate(client.send, baseUrl, route);
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "dark"
  );
  scenarios.push("fresh visit defaults to dark");

  for (const width of [320, 390, 768, 1440]) {
    await client.send("Emulation.setDeviceMetricsOverride", {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: width < 760,
    });
    for (const mode of tokens.modes) {
      await setMode(mode.toLowerCase());
      const row = await evaluate(client.send, inspect);
      assert.equal(row.theme, mode.toLowerCase());
      assert.equal(row.colorScheme, mode.toLowerCase());
      assert.equal(row.canvas, expected("background/canvas", mode));
      assert.equal(row.panel, expected("background/surface", mode));
      assert.equal(row.primaryText, expected("text/primary", mode));
      assert.equal(row.sectionText, expected("text/secondary", mode));
      assert.equal(row.button.background, expected("action/primary", mode));
      assert.equal(row.button.color, expected("action/on-primary", mode));
      assert.ok(contrast(row.button.color, row.button.background) >= 4.5);
      assert.equal(row.modePressed, String(mode === "Light"));
      assert.equal(row.siteSurface, "rgb(8, 11, 18)");
      assert.ok(
        row.globalTheme.includes("dark") && !row.globalTheme.includes("light")
      );
      assert.ok(
        row.scrollWidth <= width + 1,
        `${mode}/${width}: horizontal overflow ${row.scrollWidth}`
      );
      assert.deepEqual(
        row.smallControls,
        [],
        `${mode}/${width}: control target below 44 px`
      );
      assert.ok(
        row.toggle.width >= 44 &&
          row.toggle.height >= 44 &&
          row.toggle.right <= width
      );
      assert.ok(row.dataFont.includes("IBM Plex Mono"));
      assert.ok(
        row.bodyFont.includes("DM Sans") &&
          row.headingFont.includes("Space Grotesk")
      );
      for (const state of row.statuses) {
        assert.equal(
          state.color,
          expected(`status/${state.status}/text`, mode)
        );
        assert.equal(
          state.background,
          expected(`status/${state.status}/background`, mode)
        );
        assert.equal(state.text.toLowerCase(), state.status);
        assert.ok(contrast(state.color, state.background) >= 4.5);
      }
      for (const item of row.readableText) {
        const ratio = contrast(item.color, item.background);
        assert.ok(
          ratio >= 4.5,
          `${mode}/${width}: ${item.selector} contrast ${ratio}`
        );
        assert.ok(
          item.size >= 12,
          `${mode}/${width}: ${item.selector} below 12 px`
        );
      }
      for (const label of [
        "PROTOTYPE",
        "FICTIONAL WORKSPACE",
        "Fictional data. No system access.",
        "No live or qualified evidence.",
        "Browser-local simulation. No external action.",
        "All records are fictional interface examples.",
        "No durable receipt, cryptographic verification, or production qualification.",
      ]) {
        assert.ok(
          row.labels.includes(label),
          `Missing prototype boundary: ${label}`
        );
      }
      delete row.labels;
      rows.push({ width, mode, ...row });
      if (width === 1440) {
        const target = await evaluate(
          client.send,
          "(() => {const button=document.querySelector('.je-button-primary');button.scrollIntoView({block:'center',behavior:'instant'});const r=button.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()"
        );
        await client.send("Input.dispatchMouseEvent", {
          type: "mouseMoved",
          ...target,
        });
        await sleep(200);
        const hover = await evaluate(
          client.send,
          "({color:getComputedStyle(document.querySelector('.je-button-primary')).color,background:getComputedStyle(document.querySelector('.je-button-primary')).backgroundColor})"
        );
        assert.equal(hover.background, expected("action/hover", mode));
        assert.equal(hover.color, expected("action/on-primary", mode));
        assert.ok(contrast(hover.color, hover.background) >= 4.5);
        scenarios.push(
          `${mode} enabled primary hover uses qualified action pair`
        );
        await client.send("Input.dispatchMouseEvent", {
          type: "mouseMoved",
          x: 1,
          y: 1,
        });
        await evaluate(
          client.send,
          "scrollTo({top:0,left:0,behavior:'instant'})"
        );
        await sleep(200);
      }
      if (width === 390 || width === 1440) {
        const metrics = await client.send("Page.getLayoutMetrics");
        const screenshot = await client.send("Page.captureScreenshot", {
          format: "png",
          captureBeyondViewport: true,
          clip: {
            x: 0,
            y: 0,
            width,
            height: metrics.cssContentSize.height,
            scale: 1,
          },
        });
        await writeFile(
          path.join(
            output,
            `evidence-engine-${mode.toLowerCase()}-${width}.png`
          ),
          Buffer.from(screenshot.data, "base64")
        );
      }
    }
  }

  await setMode("dark");
  await evaluate(
    client.send,
    "document.querySelector('.je-theme-toggle').focus()"
  );
  assert.equal(
    await evaluate(client.send, "document.activeElement.className"),
    "je-theme-toggle"
  );
  await pressKey("Enter", "Enter", 13);
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "light"
  );
  assert.equal(
    await evaluate(client.send, "localStorage.getItem('jcee-product-theme')"),
    "light"
  );
  const focus = await evaluate(
    client.send,
    "({color:getComputedStyle(document.querySelector('.je-theme-toggle')).outlineColor,width:getComputedStyle(document.querySelector('.je-theme-toggle')).outlineWidth,visible:document.querySelector('.je-theme-toggle').matches(':focus-visible')})"
  );
  assert.equal(focus.color, expected("border/focus", "Light"));
  assert.equal(focus.width, "2px");
  assert.ok(focus.visible);
  assert.ok(contrast(focus.color, expected("background/canvas", "Light")) >= 3);
  await navigate(client.send, baseUrl, route);
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "light"
  );
  scenarios.push("keyboard toggle, visible focus and persisted light reload");

  // Appearance changes must not reset the current review task.
  await evaluate(
    client.send,
    "[...document.querySelectorAll('.je-filters button')].find(e=>e.textContent==='Needs review').click()"
  );
  await evaluate(
    client.send,
    "document.querySelector('.je-theme-toggle').click()"
  );
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-filters button[aria-pressed=true]').textContent"
    ),
    "Needs review"
  );
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelectorAll('.je-record-row').length"
    ),
    2
  );
  await evaluate(client.send, "document.querySelector('.je-reset').click()");
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "dark"
  );
  scenarios.push(
    "theme switch preserves review filter; resetting example preserves preference"
  );

  for (const mode of ["light", "dark"]) {
    await setMode(mode);
    await evaluate(
      client.send,
      "[...document.querySelectorAll('.je-nav-item')].find(e=>e.textContent==='Evidence boundaries').click()"
    );
    const modal = await evaluate(
      client.send,
      "({focus:document.activeElement.getAttribute('aria-label'),bg:getComputedStyle(document.querySelector('.je-modal')).backgroundColor,text:document.querySelector('.je-modal').textContent})"
    );
    assert.equal(modal.focus, "Close evidence boundaries");
    assert.equal(
      modal.bg,
      expected("background/surface", mode === "light" ? "Light" : "Dark")
    );
    assert.ok(
      modal.text.includes(
        "No real systems, VOW engine, or live telemetry are connected."
      )
    );
    assert.ok(
      modal.text.includes(
        "does not establish production readiness or customer outcomes"
      )
    );
    await pressKey("Tab", "Tab", 9);
    assert.equal(
      await evaluate(
        client.send,
        "document.activeElement.getAttribute('aria-label')"
      ),
      "Close evidence boundaries"
    );
    await pressKey("Escape", "Escape", 27);
    assert.equal(
      await evaluate(
        client.send,
        "Boolean(document.querySelector('.je-modal'))"
      ),
      false
    );
  }
  scenarios.push(
    "both themes retain modal disclosures, focus containment and Escape dismissal"
  );

  await setMode("not-a-theme");
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "dark"
  );
  // Ignore the known Umami exception only while the storage fault is injected.
  const blocked = await client.send("Page.addScriptToEvaluateOnNewDocument", {
    source:
      "Storage.prototype.getItem = function(){throw new Error('storage blocked for theme check')}; Storage.prototype.setItem = function(){throw new Error('storage blocked for theme check')};",
  });
  storageBlockActive = true;
  await navigate(client.send, baseUrl, route);
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "dark"
  );
  await evaluate(
    client.send,
    "document.querySelector('.je-theme-toggle').click()"
  );
  assert.equal(
    await evaluate(
      client.send,
      "document.querySelector('.je-app').dataset.wdsTheme"
    ),
    "light"
  );
  await client.send("Page.removeScriptToEvaluateOnNewDocument", {
    identifier: blocked.identifier,
  });
  await navigate(client.send, baseUrl, route);
  storageBlockActive = false;
  scenarios.push(
    "invalid saved preference and blocked storage fall back safely; in-memory toggle works"
  );

  await client.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await evaluate(
    client.send,
    "document.querySelector('.je-button-primary').click()"
  );
  const motion = await evaluate(
    client.send,
    "({animation:getComputedStyle(document.querySelector('.je-spinner')).animationName,transition:getComputedStyle(document.querySelector('.je-theme-toggle')).transitionDuration,duration:getComputedStyle(document.querySelector('.je-app')).getPropertyValue('--wds-duration-standard').trim()})"
  );
  assert.equal(motion.animation, "none");
  assert.equal(motion.transition, "0s");
  assert.equal(motion.duration, "0ms");
  scenarios.push("reduced motion removes spinner animation and transitions");

  await client.send("Emulation.setDeviceMetricsOverride", {
    width: 320,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await setMode("light");
  await evaluate(client.send, "document.querySelector('.je-menu').click()");
  const drawer = await evaluate(
    client.send,
    "(() => { const sidebar=document.querySelector('.je-sidebar').getBoundingClientRect(),bar=document.querySelector('.je-topbar').getBoundingClientRect(); return {top:sidebar.top,bottom:sidebar.bottom,right:sidebar.right,barBottom:bar.bottom,visible:getComputedStyle(document.querySelector('.je-sidebar')).display};})()"
  );
  assert.equal(drawer.visible, "flex");
  assert.ok(
    drawer.top >= drawer.barBottom - 1,
    "Mobile drawer must start below the product toolbar"
  );
  assert.ok(drawer.right <= 320);
  scenarios.push(
    "expanded mobile workspace drawer stays below product toolbar and within viewport width"
  );

  await navigate(client.send, baseUrl, "/");
  const readMarketing = () => evaluate(client.send, `({
    surface: getComputedStyle(document.querySelector('.landing-home')).backgroundColor,
    headingSize: getComputedStyle(document.querySelector('#landing-title')).fontSize,
    layout: document.querySelector('.landing-home').dataset.wdsMode
  })`);
  const marketingLight = await readMarketing();
  await evaluate(client.send, "localStorage.setItem('jcee-product-theme', 'dark')");
  await navigate(client.send, baseUrl, "/");
  assert.deepEqual(await readMarketing(), marketingLight);
  assert.equal(marketingLight.layout, "Light");
  scenarios.push("stored product theme leaves the narrow marketing page unchanged");
  assert.deepEqual(client.runtimeErrors, []);
  assert.deepEqual(client.networkFailures, []);
  console.log(
    `Product theme PASS: ${rows.length} theme/viewport combinations and ${scenarios.length} behavioral scenarios`
  );
} catch (error) {
  failure = error;
  console.error(error);
  if (client) {
    try {
      const screenshot = await client.send("Page.captureScreenshot", {
        format: "png",
      });
      await writeFile(
        path.join(output, "failure-viewport.png"),
        Buffer.from(screenshot.data, "base64")
      );
    } catch {
      // Keep the original assertion or runtime failure as the gate result.
    }
  }
  process.exitCode = 1;
} finally {
  await mkdir(output, { recursive: true });
  await writeFile(
    path.join(output, "results.json"),
    JSON.stringify(
      {
        sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], {
          encoding: "utf8",
        }).trim(),
        status: failure ? "FAIL" : "PASS",
        error: failure?.stack,
        rows,
        scenarios,
        runtimeErrors: client?.runtimeErrors,
        managedStorageExceptions,
        networkFailures: client?.networkFailures,
      },
      null,
      2
    ) + "\n"
  );
  await writeFile(path.join(output, "server.log"), server.output.join(""));
  await writeFile(path.join(output, "browser.log"), browser.output.join(""));
  client?.close();
  await Promise.all([stop(server.child), stop(browser.child)]);
  await removeProfileDirectory(profile);
}
