/**
 * Opens the drapes when the guest presses the button. The page stays locked
 * on the closed drapes until then, and starts there again on every load.
 *
 * The opening is a timed 0..1 progress value, exposed as the CSS custom
 * property --p on the scene behind the drapes (not on the stage: a custom
 * property on an ancestor makes the browser restyle the whole subtree on
 * every frame).
 */

const DURATION = 3000; // ms

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/**
 * @param {object} o
 * @param {HTMLElement} o.stage
 * @param {HTMLButtonElement} o.button
 * @param {HTMLElement} o.main                    content below the stage
 * @param {(progress: number) => void} o.onProgress
 */
export function initDrapes({ stage, button, main, onProgress }) {
  const root = document.documentElement;
  const behind = stage.querySelector('.stage__behind');
  const hero = stage.querySelector('.hero');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setProgress(p) {
    behind.style.setProperty('--p', p.toFixed(3));
    onProgress(p);
  }

  function setLocked(locked) {
    root.classList.toggle('is-locked', locked);
    // Keeps the keyboard and screen readers out of what can't be seen yet.
    behind.inert = locked;
    main.inert = locked;
  }

  function finish() {
    setProgress(1);
    setLocked(false);
    stage.classList.add('is-open');
    // The button is gone, so hand the focus on to what it revealed.
    hero.focus({ preventScroll: true });
  }

  function open() {
    button.disabled = true;
    stage.classList.add('is-opening');
    if (reducedMotion.matches) {
      finish();
      return;
    }
    const start = performance.now();
    requestAnimationFrame(function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      if (t >= 1) {
        finish();
        return;
      }
      setProgress(easeInOut(t));
      requestAnimationFrame(frame);
    });
  }

  window.scrollTo(0, 0);
  setLocked(true);
  setProgress(0);
  button.addEventListener('click', open, { once: true });

  // The hint that there is more below has done its job after the first scroll.
  window.addEventListener('scroll', () => stage.classList.add('is-scrolled'), { once: true, passive: true });
}
