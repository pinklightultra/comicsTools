/**
 * Tests for comic-cropper/crop-utils.js using Node's built-in assert.
 * Run from the repository root: node comic-cropper/tests/crop-utils.test.js
 */
"use strict";

const assert = require("node:assert");
const utils = require("../crop-utils.js");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("ok - " + name);
  } catch (err) {
    failed++;
    console.error("not ok - " + name);
    console.error(err && err.stack ? err.stack : err);
  }
}

function approx(actual, expected, eps) {
  const tol = eps == null ? 1e-9 : eps;
  assert.ok(
    Math.abs(actual - expected) <= tol,
    "expected " + expected + " but got " + actual
  );
}

test("clamp keeps values inside the range", () => {
  assert.strictEqual(utils.clamp(5, 0, 10), 5);
  assert.strictEqual(utils.clamp(-3, 0, 10), 0);
  assert.strictEqual(utils.clamp(42, 0, 10), 10);
});

test("snapVal rounds to the 8 px grid only when enabled", () => {
  assert.strictEqual(utils.snapVal(11, true), 8);
  assert.strictEqual(utils.snapVal(13, true), 16);
  assert.strictEqual(utils.snapVal(-5, true), -8);
  assert.strictEqual(utils.snapVal(13, false), 13);
  assert.strictEqual(utils.snapVal(13, true, 10), 10);
});

test("normalizeRect handles drags in any direction", () => {
  assert.deepStrictEqual(utils.normalizeRect(10, 20, 50, 80), { x: 10, y: 20, w: 40, h: 60 });
  assert.deepStrictEqual(utils.normalizeRect(50, 80, 10, 20), { x: 10, y: 20, w: 40, h: 60 });
  assert.deepStrictEqual(utils.normalizeRect(30, 10, 10, 40), { x: 10, y: 10, w: 20, h: 30 });
  assert.deepStrictEqual(utils.normalizeRect(5, 5, 5, 5), { x: 5, y: 5, w: 0, h: 0 });
});

test("clampBleed clamps to 0..64 and treats bad input as 0", () => {
  assert.strictEqual(utils.clampBleed(12), 12);
  assert.strictEqual(utils.clampBleed(-5), 0);
  assert.strictEqual(utils.clampBleed(100), 64);
  assert.strictEqual(utils.clampBleed(64), 64);
  assert.strictEqual(utils.clampBleed("20"), 20);
  assert.strictEqual(utils.clampBleed(undefined), 0);
  assert.strictEqual(utils.clampBleed("not a number"), 0);
});

test("expandBleed grows all four sides when room exists", () => {
  assert.deepStrictEqual(
    utils.expandBleed(100, 100, 200, 150, 12, 1000, 1000),
    { x: 88, y: 88, w: 224, h: 174 }
  );
});

test("expandBleed with zero bleed returns the crop unchanged", () => {
  assert.deepStrictEqual(
    utils.expandBleed(100, 100, 200, 150, 0, 1000, 1000),
    { x: 100, y: 100, w: 200, h: 150 }
  );
});

test("expandBleed clamps at left and top page edges", () => {
  assert.deepStrictEqual(
    utils.expandBleed(5, 3, 100, 80, 12, 1000, 1000),
    { x: 0, y: 0, w: 117, h: 95 }
  );
});

test("expandBleed clamps at right and bottom page edges", () => {
  assert.deepStrictEqual(
    utils.expandBleed(880, 900, 115, 95, 12, 1000, 1000),
    { x: 868, y: 888, w: 132, h: 112 }
  );
});

test("expandBleed clamps on all sides for a crop near both corners", () => {
  assert.deepStrictEqual(
    utils.expandBleed(2, 2, 199, 199, 50, 200, 200),
    { x: 0, y: 0, w: 200, h: 200 }
  );
});

test("expandBleed ignores negative bleed", () => {
  assert.deepStrictEqual(
    utils.expandBleed(10, 10, 50, 50, -20, 200, 200),
    { x: 10, y: 10, w: 50, h: 50 }
  );
});

test("expandBleed never returns a dimension below 1", () => {
  assert.deepStrictEqual(
    utils.expandBleed(0, 0, 0, 0, 0, 0, 0),
    { x: 0, y: 0, w: 1, h: 1 }
  );
});

test("constrainCrop enforces the minimum crop size", () => {
  const page = { width: 500, height: 400 };
  const crop = { x: 100, y: 100, w: 2, h: 3 };
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 100, y: 100, w: 8, h: 8 });
});

test("constrainCrop clamps a crop moved past the left or top edge", () => {
  const page = { width: 500, height: 400 };
  const crop = { x: -30, y: -12, w: 100, h: 80 };
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 0, y: 0, w: 100, h: 80 });
});

test("constrainCrop clamps a crop moved past the right or bottom edge", () => {
  const page = { width: 500, height: 400 };
  const crop = { x: 450, y: 360, w: 100, h: 80 };
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 400, y: 320, w: 100, h: 80 });
});

test("constrainCrop keeps a nudged crop inside the page without resizing it", () => {
  const page = { width: 500, height: 400 };
  const crop = { x: 490, y: 10, w: 60, h: 40 };
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 440, y: 10, w: 60, h: 40 });
  crop.x -= 10;
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 430, y: 10, w: 60, h: 40 });
});

test("constrainCrop shrinks a crop larger than the page to the page", () => {
  const page = { width: 500, height: 400 };
  const crop = { x: -20, y: -20, w: 700, h: 600 };
  utils.constrainCrop(page, crop);
  assert.deepStrictEqual(crop, { x: 0, y: 0, w: 500, h: 400 });
});

test("transformCropCw90 remaps a crop to the rotated page axes", () => {
  const page = { width: 600, height: 400 };
  const crop = { id: "c1", name: "panel", x: 10, y: 20, w: 100, h: 50 };
  const cw = utils.transformCropCw90(crop, page.width, page.height);
  assert.deepStrictEqual(cw, { id: "c1", name: "panel", x: 330, y: 10, w: 50, h: 100 });
  // Rotated page is 400 x 600; the crop must fit inside it.
  assert.ok(cw.x >= 0 && cw.y >= 0);
  assert.ok(cw.x + cw.w <= page.height && cw.y + cw.h <= page.width);
});

test("transformCropCcw90 remaps a crop to the rotated page axes", () => {
  const page = { width: 600, height: 400 };
  const crop = { id: "c1", name: "panel", x: 10, y: 20, w: 100, h: 50 };
  const ccw = utils.transformCropCcw90(crop, page.width, page.height);
  assert.deepStrictEqual(ccw, { id: "c1", name: "panel", x: 20, y: 490, w: 50, h: 100 });
  assert.ok(ccw.x >= 0 && ccw.y >= 0);
  assert.ok(ccw.x + ccw.w <= page.height && ccw.y + ccw.h <= page.width);
});

test("CW and CCW transforms return to the original rectangle", () => {
  const page = { width: 800, height: 600 };
  const crop = { id: "a", name: "one", x: 123, y: 45, w: 210, h: 90 };
  const cw = utils.transformCropCw90(crop, page.width, page.height);
  const back = utils.transformCropCcw90(cw, page.height, page.width);
  assert.deepStrictEqual(back, crop);
  const ccw = utils.transformCropCcw90(crop, page.width, page.height);
  const backCw = utils.transformCropCw90(ccw, page.height, page.width);
  assert.deepStrictEqual(backCw, crop);
});

test("exportDimensions scales and rounds source dimensions", () => {
  assert.deepStrictEqual(utils.exportDimensions(200, 150, 3), { width: 600, height: 450 });
  assert.deepStrictEqual(utils.exportDimensions(101, 99, 2), { width: 202, height: 198 });
  assert.deepStrictEqual(utils.exportDimensions(33, 33, 1.5), { width: 50, height: 50 });
  assert.deepStrictEqual(utils.exportDimensions(10.4, 10.6, 1), { width: 10, height: 11 });
});

test("exportDimensions never returns zero for tiny crops or scales", () => {
  assert.deepStrictEqual(utils.exportDimensions(1, 1, 0.1), { width: 1, height: 1 });
  assert.deepStrictEqual(utils.exportDimensions(0, 0, 3), { width: 1, height: 1 });
});

test("exportDimensions matches expandBleed source rect at default 3x", () => {
  const br = utils.expandBleed(100, 100, 200, 150, 12, 1000, 1000);
  assert.deepStrictEqual(utils.exportDimensions(br.w, br.h, 3), { width: 672, height: 522 });
});

test("sanitizeFilename replaces unsafe characters and spaces", () => {
  assert.strictEqual(utils.sanitizeFilename("page1-panel3"), "page1-panel3");
  assert.strictEqual(utils.sanitizeFilename("panel: one/two?"), "panel__one_two_");
  assert.strictEqual(utils.sanitizeFilename("  two   words  "), "_two_words_");
  assert.strictEqual(utils.sanitizeFilename(""), "panel");
  assert.strictEqual(utils.sanitizeFilename(null), "panel");
  assert.strictEqual(utils.sanitizeFilename("a".repeat(200)).length, 120);
});

test("sanitizeFilename strips control characters", () => {
  assert.strictEqual(utils.sanitizeFilename("bad\u0000name\u001f"), "bad_name_");
});

if (failed) {
  console.error(failed + " test(s) failed, " + passed + " passed");
  process.exit(1);
}
console.log(passed + " test(s) passed");
