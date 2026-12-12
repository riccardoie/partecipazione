/**
 * Keeps an element's text on one line by shrinking its font size just
 * enough to fit its width (never growing past the CSS size). Re-fits once
 * web fonts have loaded, since the script font is wider than the fallback,
 * and on width changes.
 *
 * @param {HTMLElement} el
 */
export function fitToWidth(el) {
  function fit() {
    el.style.fontSize = ''; // back to the CSS size
    const available = el.clientWidth;
    const needed = el.scrollWidth;
    if (needed > available) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = `${Math.floor(size * (available / needed) * 0.98)}px`;
    }
  }

  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastWidth) {
      lastWidth = window.innerWidth;
      fit();
    }
  });
  document.fonts?.ready.then(fit);
  fit();
}
