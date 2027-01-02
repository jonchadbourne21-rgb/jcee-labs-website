// Copyright (c) 2026 Jonathan Chadbourne.
// Exercise the browser-only booking workspace at desktop and phone widths.
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  sleep, findOpenPort, start, stop, removeProfileDirectory, waitForUrl, connect, navigate, evaluate,
} from "./browser-test-helpers.mjs";

const appPort = await findOpenPort();
const debugPort = await findOpenPort();
const profile = path.join(tmpdir(), `jcee-workspace-${process.pid}`);
const base = `http://127.0.0.1:${appPort}`;
const app = start(process.execPath, ["dist/index.js"], {
  env: { ...process.env, PORT: String(appPort), NODE_ENV: "production" },
});
const browser = start(process.env.CHROMIUM_BIN || "chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "about:blank",
]);

const workspace = "#workspace [data-interactive=true]";
const scenario = "We are checking Friday’s calendar.";
let page;
try {
  await waitForUrl(`${base}/`, "website");
  page = await connect(debugPort);
  const { send } = page;
  const state = () => evaluate(send, `(() => {
    const panel = document.querySelector('${workspace}');
    const active = panel.querySelector('.air-inbox-nav-button[aria-pressed=true]');
    const review = panel.querySelector('.air-inbox-review');
    return {
      stage: Number(panel.dataset.stage),
      active: active.textContent.trim(),
      draft: panel.querySelector('textarea').value,
      reviewed: panel.dataset.reviewed === 'true',
      unconfirmed: !review.hidden && review.textContent.includes('Booking unconfirmed'),
      scope: panel.querySelector('.air-inbox-footer').textContent.includes('no messages are sent'),
      transform: getComputedStyle(panel).transform,
      fits: panel.getBoundingClientRect().left >= -1 && panel.getBoundingClientRect().right <= innerWidth + 1
        && document.documentElement.scrollWidth <= innerWidth + 1
    };
  })()`);
  const waitFor = async (predicate, label) => {
    let current;
    for (let retry = 0; retry < 30; retry++) {
      current = await state();
      if (predicate(current)) return current;
      await sleep(50);
    }
    assert.fail(`${label}: ${JSON.stringify(current)}`);
  };
  const click = selector => evaluate(send, `document.querySelector(${JSON.stringify(`${workspace} ${selector}`)}).click()`);

  for (const [width, height, motion] of [[1440, 900, "no-preference"], [390, 844, "reduce"]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 760 });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }] });
    await navigate(send, base, "/");
    const initial = await waitFor(s => s.stage === 1 && s.fits, "Workspace draft and layout");
    assert.ok(initial.scope);
    assert.ok(initial.active.startsWith("Drafts"));
    assert.equal(initial.transform === "none", motion === "reduce");

    await evaluate(send, `(() => {
      const draft = document.querySelector('${workspace} textarea');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(draft, ${JSON.stringify(scenario)});
      draft.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await waitFor(s => s.draft === scenario, "Editable draft");
    await click(".air-inbox-sidebar button:first-of-type");
    await waitFor(s => s.stage === 0 && s.active.startsWith("Inbox"), "Inbox folder");
    await click(".air-inbox-request-details button");
    await waitFor(s => s.stage === 1 && s.draft === scenario, "Retained draft");
    await click(".air-inbox-draft > button");
    await waitFor(s => s.stage === 2 && s.unconfirmed && !s.reviewed, "Review leaves booking unconfirmed");
    await click(".air-inbox-review button");
    await waitFor(s => s.reviewed && s.unconfirmed, "Sample review preserves the unresolved outcome");
    await click(".air-inbox-review button");
    await waitFor(s => !s.reviewed && s.unconfirmed, "Sample review reset");
  }
  assert.deepEqual(page.runtimeErrors, []);
  console.log("Booking workspace passed desktop and reduced-motion phone checks: editing, folders, review and reset.");
} catch (error) {
  console.error(error);
  console.error(app.output.join(""), browser.output.join(""));
  process.exitCode = 1;
} finally {
  page?.close();
  await stop(browser.child);
  await stop(app.child);
  await removeProfileDirectory(profile);
}
