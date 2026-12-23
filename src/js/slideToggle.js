/**
 * Smoothly opens and closes a block by animating its height and opacity.
 * The `hidden` attribute stays the source of truth at rest, so a closed
 * block is out of the tab order and takes no space. Toggling mid-animation
 * carries on from wherever the block currently is.
 *
 * @param {HTMLElement} el a direct child of a grid or flex column
 * @returns {(open: boolean) => void}
 */
export function createSlideToggle(el, { duration = 500 } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isOpen = !el.hidden;
  let animation = null;

  return function toggle(open) {
    if (open === isOpen) return;
    isOpen = open;

    if (reducedMotion.matches || !el.animate) {
      el.hidden = !open;
      return;
    }

    // A closed block also cancels the parent's gap, which would otherwise
    // appear in one jump as soon as the block is displayed.
    const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
    const closed = { height: '0px', marginTop: `${-gap}px`, opacity: 0 };

    let from = closed;
    if (!el.hidden) {
      const { height, marginTop, opacity } = getComputedStyle(el);
      from = { height, marginTop, opacity };
    }
    animation?.cancel();
    el.hidden = false;
    const to = open ? { height: `${el.offsetHeight}px`, marginTop: '0px', opacity: 1 } : closed;

    el.inert = !open;
    // Only clipped while moving, so focus rings aren't cut off at rest.
    el.style.overflow = 'hidden';
    const current = el.animate([from, to], { duration, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    animation = current;
    current.onfinish = () => {
      el.hidden = !open;
      el.inert = false;
      el.style.overflow = '';
      current.cancel(); // back to the natural, responsive height
      animation = null;
    };
  };
}
