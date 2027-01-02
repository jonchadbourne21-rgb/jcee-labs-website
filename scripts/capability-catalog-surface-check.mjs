// Copyright (c) 2026 Jonathan Chadbourne.
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  findOpenPort, start, stop, removeProfileDirectory, waitForUrl, connect, navigate, evaluate,
} from "./browser-test-helpers.mjs";

const solutions = [
  "agent-governance", "human-approval", "agent-authorization", "recovery-audit",
  "durable-execution", "agent-testing", "order-reconciliation", "knowledge-governance",
];
const capabilities = [
  "authorization", "consequence-control", "durable-recovery", "evidence-verification",
  "receipts-and-audit", "governed-knowledge", "connected-workflows", "qualification",
];
const appPort = await findOpenPort();
const debugPort = await findOpenPort();
const profile = path.join(tmpdir(), `jcee-capability-${process.pid}`);
const base = `http://127.0.0.1:${appPort}`;
const app = start(process.execPath, ["dist/index.js"], {
  env: { ...process.env, PORT: String(appPort), NODE_ENV: "production" },
});
const browser = start(process.env.CHROMIUM_BIN || "chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "about:blank",
]);

let page;
try {
  await waitForUrl(`${base}/`, "website");
  page = await connect(debugPort);
  const { send } = page;
  for (const width of [390, 1000, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 760 });
    await navigate(send, base, "/solutions");
    const result = await evaluate(send, `(() => {
      const index = document.querySelector('.buyer-solution-index');
      const cards = [...document.querySelectorAll('.buyer-solution-card')];
      return {
        destinations: [...index.querySelectorAll('a')].map(link => link.hash.slice(1)),
        targets: cards.map(card => card.id),
        examples: cards.map(card => card.querySelectorAll('.buyer-solution-example dd').length),
        distinctColors: new Set(cards.map(card => getComputedStyle(card.querySelector('.buyer-solution-example')).backgroundColor)).size,
        tappable: [...index.querySelectorAll('a')].every(link => link.getBoundingClientRect().height >= 44),
        overflow: document.documentElement.scrollWidth > innerWidth + 1
      };
    })()`);
    assert.deepEqual(result.destinations, solutions);
    assert.deepEqual(result.targets, solutions);
    assert.ok(result.examples.every(count => count === 3));
    assert.equal(result.distinctColors, solutions.length);
    assert.ok(result.tappable && !result.overflow, `${width}px Solutions layout: ${JSON.stringify(result)}`);
  }

  await navigate(send, base, "/technology");
  const details = await evaluate(send, "[...document.querySelectorAll('.capability-details__item')].map(el => el.id)");
  assert.deepEqual(details, capabilities.map(id => `detail-${id}`), "Technology detail targets changed");
  assert.deepEqual(page.runtimeErrors, []);
  console.log("Solutions catalog check passed at three widths, with all eight technical reference targets retained.");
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
