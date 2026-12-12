/**
 * Maps scroll position inside the stage to a 0..1 progress value and
 * exposes it as the CSS custom property --p on the few elements that use
 * it (not on the stage: a custom property on an ancestor makes the browser
 * restyle the whole subtree on every scroll frame).
 *
 * @param {HTMLElement} stage
 * @param {(progress: number) => void} [onProgress]
 */
export function initDrapes(stage, onProgress) {
  let ticking = false;
  let last = -1;
  const targets = stage.querySelectorAll('.stage__behind, .scroll-hint');

  // Cached geometry: reading layout (getBoundingClientRect) on every scroll
  // frame can force a synchronous layout. Refreshed on resize.
  let stageTop = 0;
  let scrollable = 1;
  function measure() {
    stageTop = stage.offsetTop;
    scrollable = stage.offsetHeight - window.innerHeight;
  }

  // Scroll used for opening; the remainder holds the revealed scene still.
  const OPEN_PORTION = 0.85;

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function update() {
    ticking = false;
    const raw = scrollable > 0 ? (window.scrollY - stageTop) / scrollable : 1;
    const t = Math.min(Math.max(raw / OPEN_PORTION, 0), 1);
    const p = Math.round(easeInOut(t) * 1000) / 1000;

    if (p === last) return;
    last = p;

    for (const el of targets) el.style.setProperty('--p', String(p));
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
  window.addEventListener('resize', () => {
    measure();
    requestUpdate();
  });
  measure();
  update();
}
