/**
 * Shared palette and pre-rendered glow / flare sprites for the canvas effects.
 */

export const COLORS = {
  white: [255, 255, 255],
  ice: [214, 226, 255],
  gold: [243, 214, 130],
  deepGold: [212, 175, 55],
};

export const rand = (min, max) => min + Math.random() * (max - min);
export const pick = (weighted) => {
  let r = Math.random();
  for (const [value, weight] of weighted) {
    if ((r -= weight) <= 0) return value;
  }
  return weighted[weighted.length - 1][0];
};
export const rgba = ([r, g, b], a) => `rgba(${r}, ${g}, ${b}, ${a})`;

/** Pre-rendered glow sprite for a given colour (cheaper than per-frame gradients). */
export function makeGlowSprite(color, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, rgba(color, 1));
  grad.addColorStop(0.15, rgba(color, 0.8));
  grad.addColorStop(0.4, rgba(color, 0.18));
  grad.addColorStop(1, rgba(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Pre-rendered four-point flare used for glitter flashes. */
export function makeFlareSprite(color, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const mid = size / 2;

  const ray = (horizontal) => {
    const grad = horizontal
      ? g.createLinearGradient(0, mid, size, mid)
      : g.createLinearGradient(mid, 0, mid, size);
    grad.addColorStop(0, rgba(color, 0));
    grad.addColorStop(0.5, rgba(color, 1));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    if (horizontal) g.fillRect(0, mid - 1, size, 2);
    else g.fillRect(mid - 1, 0, 2, size);
  };
  ray(true);
  ray(false);

  // Shorter diagonal rays for a jewel-like sparkle.
  g.save();
  g.translate(mid, mid);
  g.rotate(Math.PI / 4);
  g.scale(0.45, 0.45);
  g.translate(-mid, -mid);
  ray(true);
  ray(false);
  g.restore();

  g.drawImage(makeGlowSprite(color, size / 2), size / 4, size / 4);
  return c;
}
