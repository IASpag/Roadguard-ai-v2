// Visual feedback only: moves the light to the pointer and marks presses.
(() => {
  const SELECTOR =
    ".btn, .nav-group a, .brand-badge, .status-select, #map-status-filter, .field select, .stat-card, .report-card, .leaflet-bar a";

  const find = (e) => (e.target instanceof Element ? e.target.closest(SELECTOR) : null);
  const pressed = new Set();
  let frame = 0;
  let last = null;

  function aim(el, x, y) {
    const box = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${x - box.left}px`);
    el.style.setProperty("--my", `${y - box.top}px`);
  }

  function release() {
    pressed.forEach((el) => setTimeout(() => el.classList.remove("is-pressed"), 140));
    pressed.clear();
  }

  // Capture phase, so Leaflet controls (which stop propagation) still respond
  const options = { capture: true, passive: true };

  document.addEventListener(
    "pointermove",
    (e) => {
      const el = find(e);
      if (!el) return;
      last = { el, x: e.clientX, y: e.clientY };
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        aim(last.el, last.x, last.y);
      });
    },
    options
  );

  document.addEventListener(
    "pointerdown",
    (e) => {
      const el = find(e);
      if (!el) return;
      aim(el, e.clientX, e.clientY);
      el.classList.add("is-pressed");
      pressed.add(el);
    },
    options
  );

  document.addEventListener("pointerup", release, options);
  document.addEventListener("pointercancel", release, options);
})();
