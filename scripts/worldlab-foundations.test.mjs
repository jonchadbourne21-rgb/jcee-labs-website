import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import test from "node:test";
import { renderFoundations, slug } from "./generate-worldlab-foundations.mjs";

const bytes = await readFile("design/worldlab.tokens.json");
const tokens = JSON.parse(bytes);
const css = await readFile(tokens.mapping.generatedCss, "utf8");
const hash = createHash("sha256").update(bytes).digest("hex");
const luminance = hex => {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map(channel => {
      const value = parseInt(channel, 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const values = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (values[1] + 0.05) / (values[0] + 0.05);
};

test("all semantic modes resolve to known primitives and stable CSS names", () => {
  assert.deepEqual(tokens.modes, ["Light", "Dark"]);
  for (const [name, modes] of Object.entries(tokens.colors.semantic)) {
    assert.deepEqual(Object.keys(modes), tokens.modes, name);
    for (const mode of tokens.modes) {
      assert.match(tokens.colors.primitives[modes[mode]], /^#[0-9a-f]{6}$/);
      assert.ok(
        css.includes(
          `--wds-color-${slug(name)}: var(--wds-palette-${slug(modes[mode])})`
        )
      );
    }
  }
  assert.equal(slug("Display/Hero Compact"), "display-hero-compact");
  assert.ok(css.includes("--wds-space-0-5: 2px"));
  const declarations = [...css.matchAll(/(--wds-[\w-]+):/g)].map(
    match => match[1]
  );
  for (const reference of css.matchAll(/var\((--wds-[\w-]+)\)/g)) {
    assert.ok(
      declarations.includes(reference[1]),
      `Unbound reference: ${reference[1]}`
    );
  }
});

test("generated CSS exactly matches the shared manifest", () => {
  assert.equal(css, renderFoundations(tokens, hash));
  assert.equal(tokens.source.registryCommit, undefined);
  assert.equal(tokens.source.registryGate, undefined);
});

test("actual semantic pairs meet text, status, action and focus contrast", () => {
  const pairs = [];
  for (const mode of tokens.modes) {
    const check = (foreground, background, minimum) => {
      const resolve = role =>
        tokens.colors.primitives[tokens.colors.semantic[role][mode]];
      const ratio = contrast(resolve(foreground), resolve(background));
      assert.ok(
        ratio >= minimum,
        `${mode} ${foreground} / ${background}: ${ratio} < ${minimum}`
      );
      pairs.push({
        mode,
        foreground,
        background,
        ratio: +ratio.toFixed(4),
        minimum,
      });
    };
    for (const foreground of ["text/primary", "text/secondary", "text/muted"]) {
      for (const background of [
        "background/canvas",
        "background/surface",
        "background/raised",
      ]) {
        check(foreground, background, 4.5);
      }
    }
    for (const family of [
      "status/uncertain",
      "status/held",
      "status/observed",
      "feedback/success",
      "feedback/warning",
      "feedback/error",
      "feedback/info",
    ]) {
      check(`${family}/text`, `${family}/background`, 4.5);
    }
    for (const action of ["primary", "hover", "pressed"])
      check("action/on-primary", `action/${action}`, 4.5);
    for (const background of ["canvas", "surface", "raised"])
      check("border/focus", `background/${background}`, 3);
  }
  assert.deepEqual(
    tokens.contrastRequirements.pairs,
    pairs,
    "Cached manifest ratios must be current"
  );
  assert.notDeepEqual(
    tokens.colors.semantic["status/observed/text"],
    tokens.colors.semantic["feedback/success/text"]
  );
});

test("themeable component presentation contains no fixed palette colors", async () => {
  for (const file of [
    "client/src/components/magicpath/JCEEWorldLabEvidenceEngine.css",
    "client/src/components/magicpath/JCEEWorldLabEvidenceEngine.tsx",
  ]) {
    const source = await readFile(file, "utf8");
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b/i, file);
    for (const reference of source.matchAll(/var\((--wds-[\w-]+)\)/g)) {
      assert.ok(
        css.includes(`${reference[1]}:`),
        `${file}: ${reference[1]} has no generated token`
      );
    }
  }
});

test("responsive tokens agree with source query thresholds", async () => {
  const product = await readFile(
    "client/src/components/magicpath/JCEEWorldLabEvidenceEngine.css",
    "utf8"
  );
  const marketing =
    (await readFile("client/src/pages/worldlab-home.css", "utf8")) +
    (await readFile(
      "client/src/components/worldlab-product-overview.css",
      "utf8"
    ));
  for (const [name, value] of Object.entries(tokens.layout).filter(([name]) =>
    name.startsWith("breakpoint/")
  )) {
    const source = name.includes("product-") ? product : marketing;
    assert.match(source, new RegExp(`(?:max|min)-width:\\s*${value}px`), name);
  }
});
