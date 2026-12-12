/**
 * Maps scroll position inside the stage to a 0..1 progress value and
 * exposes it as the CSS custom property --p.
 *
 * @param {HTMLElement} stage
 * @param {(progress: number) => void} [onProgress]
 */
export function initDrapes(stage, onProgress) {
  let ticking = false;
  let last = -1;

  // Scroll used for opening; the remainder holds the revealed scene still.
  const OPEN_PORTION = 0.85;

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function update() {
    ticking = false;
    const rect = stage.getBoundingClientRect();
    const scrollable = stage.offsetHeight - window.innerHeight;
    const raw = scrollable > 0 ? -rect.top / scrollable : 1;
    const t = Math.min(Math.max(raw / OPEN_PORTION, 0), 1);
    const p = Math.round(easeInOut(t) * 1000) / 1000;

    if (p === last) return;
    last = p;

    stage.style.setProperty('--p', String(p));
    stage.classList.toggle('is-open', p >= 1);
    onProgress?.(p);
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();
}
