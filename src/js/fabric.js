/**
 * Procedural curtain cloth: irregular vertical folds with soft lighting.
 *
 * Returns two layers sized to the drape:
 *  - base:   the lit, opaque fabric;
 *  - shadow: crease shadows, drawn on top of the stars so the glitter
 *            dims inside the folds like it is printed on the cloth.
 */

const rand = (min, max) => min + Math.random() * (max - min);

/** Build a 1D fold profile (0 = deep crease, 1 = crest) with irregular folds. */
function buildFoldProfile(length, avgFold) {
  const profile = new Float32Array(length);
  let pos = -rand(0, avgFold);

  while (pos < length) {
    const width = avgFold * rand(0.55, 1.7);
    const depth = rand(0.45, 1);
    const peak = rand(0.3, 0.7); // where the crest sits inside the fold
    const start = Math.max(0, Math.floor(pos));
    const end = Math.min(length, Math.ceil(pos + width));

    for (let u = start; u < end; u++) {
      const t = (u - pos) / width;
      const tt = t < peak ? (0.5 * t) / peak : 0.5 + (0.5 * (t - peak)) / (1 - peak);
      profile[u] = 1 - (depth * (Math.cos(2 * Math.PI * tt) + 1)) / 2;
    }
    pos += width;
  }

  // Broad undulation so the whole curtain isn't evenly lit.
  const macroPeriod = length * rand(0.45, 0.7);
  const macroPhase = rand(0, Math.PI * 2);
  for (let u = 0; u < length; u++) {
    profile[u] *= 0.86 + 0.14 * Math.sin((u / macroPeriod) * Math.PI * 2 + macroPhase);
  }

  // Soften the transitions between folds.
  return boxBlur(boxBlur(profile, 3), 3);
}

function boxBlur(src, radius) {
  const out = new Float32Array(src.length);
  let acc = 0;
  let count = 0;
  for (let i = -radius; i < src.length; i++) {
    const add = i + radius;
    if (add < src.length) {
      acc += src[add];
      count++;
    }
    const remove = i - radius - 1;
    if (remove >= 0) {
      acc -= src[remove];
      count--;
    }
    if (i >= 0) out[i] = acc / count;
  }
  return out;
}

/**
 * @param {object} o
 * @param {number} o.width   drape width in CSS px
 * @param {number} o.height  drape height in CSS px
 * @param {number} o.offsetX drape left edge in viewport px (for global lighting)
 * @param {number} o.vw      viewport width
 * @param {boolean} o.mirror true for the right drape (folds anchored to the outer edge)
 */
export function renderFabric({ width, height, offsetX, vw, mirror }) {
  // Rendered at CSS resolution; the cloth is soft, so upscaling on hi-dpi is fine.
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));

  const avgFold = Math.min(Math.max(w * 0.11, 30), 78);
  const margin = 40;
  const profile = buildFoldProfile(w + margin * 2, avgFold);

  const base = new ImageData(w, h);
  const shadow = new ImageData(w, h);
  const b = base.data;
  const s = shadow.data;

  const phase1 = rand(0, Math.PI * 2);
  const phase2 = rand(0, Math.PI * 2);
  const phase3 = rand(0, Math.PI * 2);
  const outer = mirror ? w : 0; // folds fan out from the outer (rod) side

  for (let y = 0; y < h; y++) {
    const yn = y / h;
    // Folds widen slightly toward the hem, and are crisper near the rod.
    const flare = 1 - 0.14 * yn;
    const contrast = 1.05 - 0.25 * yn;
    const swayA = 5 * Math.sin(y * 0.0023 + phase1);
    const fall = 0.82 - 0.22 * yn; // light falls off toward the floor

    for (let x = 0; x < w; x++) {
      const sway = swayA + 3 * Math.sin(y * 0.0065 + x * 0.012 + phase2) + 1.5 * Math.sin(y * 0.017 + phase3);
      let u = outer + (x - outer) * flare + sway;
      if (mirror) u = w - u; // mirror the profile so both drapes gather outward
      const ui = Math.min(profile.length - 1, Math.max(0, Math.round(u + margin)));

      const crest = Math.min(1, Math.max(0, 1 - (1 - profile[ui]) * contrast));

      // Soft spotlight from the top centre of the screen.
      const gx = (x + offsetX - vw / 2) / (vw * 0.65);
      const light = fall + 0.38 * Math.exp(-gx * gx) * (1 - 0.55 * yn);

      // Deep blue in the creases, lighter blue on the crests, satin sheen on top.
      const sheen = Math.pow(crest, 8) * 0.45;
      const grain = (Math.random() - 0.5) * 5;
      const r = (5 + 20 * crest + 75 * sheen) * light + grain;
      const g = (10 + 30 * crest + 90 * sheen) * light + grain;
      const bl = (30 + 62 * crest + 115 * sheen) * light + grain;

      const i = (y * w + x) * 4;
      b[i] = r;
      b[i + 1] = g;
      b[i + 2] = bl;
      b[i + 3] = 255;

      s[i] = 3;
      s[i + 1] = 7;
      s[i + 2] = 22;
      s[i + 3] = Math.pow(1 - crest, 1.6) * 170;
    }
  }

  // Crease darkness (0..1) per CSS pixel, so stars can be dimmed in the folds
  // once up front instead of drawing the shadow layer over them every frame.
  const crease = new Float32Array(w * h);
  for (let i = 0; i < crease.length; i++) crease[i] = s[i * 4 + 3] / 255;

  // Crease lines (deepest point of each fold at the rod), in drape x. The
  // drape is cut into slices along these so it can gather fold by fold.
  const cuts = [];
  for (let u = 1; u < w; u++) {
    const i = u + margin;
    if (profile[i] < profile[i - 1] && profile[i] <= profile[i + 1]) cuts.push(mirror ? w - u : u);
  }
  cuts.sort((x, y) => x - y);

  return { base: toCanvas(base), shadow: toCanvas(shadow), crease, cuts, width: w, height: h };
}

function toCanvas(imageData) {
  const c = document.createElement('canvas');
  c.width = imageData.width;
  c.height = imageData.height;
  c.getContext('2d').putImageData(imageData, 0, 0);
  return c;
}
