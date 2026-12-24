/**
 * Pure geometry and export helpers for Comic Cropper.
 * Loaded in the browser before app.js (attaches window.CropUtils) and
 * require-able in Node for tests (module.exports). No DOM access.
 */
(function (root, factory) {
  "use strict";
  var utils = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = utils;
  }
  if (root) {
    root.CropUtils = utils;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var MIN_CROP = 8;
  var MAX_BLEED = 64;
  var SNAP_GRID = 8;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function snapVal(v, enabled, grid) {
    if (!enabled) return v;
    var g = grid == null ? SNAP_GRID : grid;
    return Math.round(v / g) * g;
  }

  function normalizeRect(x0, y0, x1, y1) {
    var x = Math.min(x0, x1);
    var y = Math.min(y0, y1);
    return { x: x, y: y, w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
  }

  function clampBleed(bleed) {
    return clamp(Number(bleed) || 0, 0, MAX_BLEED);
  }

  function expandBleed(x, y, w, h, bleed, pageW, pageH) {
    var b = Math.max(0, Number(bleed) || 0);
    var nx = Math.max(0, x - b);
    var ny = Math.max(0, y - b);
    var x2 = Math.min(pageW, x + w + b);
    var y2 = Math.min(pageH, y + h + b);
    return { x: nx, y: ny, w: Math.max(1, x2 - nx), h: Math.max(1, y2 - ny) };
  }

  /** Mutates crop in place: enforces minimum size and keeps it inside the page. */
  function constrainCrop(page, crop, minCrop) {
    var minSize = minCrop == null ? MIN_CROP : minCrop;
    crop.w = Math.max(minSize, crop.w);
    crop.h = Math.max(minSize, crop.h);
    crop.x = clamp(crop.x, 0, page.width - crop.w);
    crop.y = clamp(crop.y, 0, page.height - crop.h);
    crop.w = Math.min(crop.w, page.width - crop.x);
    crop.h = Math.min(crop.h, page.height - crop.y);
    return crop;
  }

  /** Transform axis-aligned crop for 90 degree CW page rotation (oldW x oldH -> oldH x oldW). */
  function transformCropCw90(crop, oldW, oldH) {
    return {
      id: crop.id,
      name: crop.name,
      x: oldH - crop.y - crop.h,
      y: crop.x,
      w: crop.h,
      h: crop.w,
    };
  }

  /** Transform axis-aligned crop for 90 degree CCW page rotation. */
  function transformCropCcw90(crop, oldW, oldH) {
    return {
      id: crop.id,
      name: crop.name,
      x: crop.y,
      y: oldW - crop.x - crop.w,
      w: crop.h,
      h: crop.w,
    };
  }

  /** Output pixel dimensions for a source rect at an export scale. */
  function exportDimensions(srcW, srcH, scale) {
    return {
      width: Math.max(1, Math.round(srcW * scale)),
      height: Math.max(1, Math.round(srcH * scale)),
    };
  }

  function sanitizeFilename(name) {
    return String(name || "panel")
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
      .replace(/\s+/g, "_")
      .slice(0, 120);
  }

  return {
    MIN_CROP: MIN_CROP,
    MAX_BLEED: MAX_BLEED,
    SNAP_GRID: SNAP_GRID,
    clamp: clamp,
    snapVal: snapVal,
    normalizeRect: normalizeRect,
    clampBleed: clampBleed,
    expandBleed: expandBleed,
    constrainCrop: constrainCrop,
    transformCropCw90: transformCropCw90,
    transformCropCcw90: transformCropCcw90,
    exportDimensions: exportDimensions,
    sanitizeFilename: sanitizeFilename,
  };
});
