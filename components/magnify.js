// magnify: items in a row grow the closer the mouse is, like the macOS dock.
// Each item gets a --scale custom property for CSS to size itself with.
//
//   magnify(container, { items: "a", amount: 0.55, reach: 150 })
//
// items  - selector for the items inside the container
// amount - extra size of the item right under the mouse (0.55 = 55% bigger)
// reach  - how far from an item's centre the effect starts (px)
//
// Mouse/trackpad only; off for touch screens and reduced motion.
// Returns a function that removes the effect.

export function magnify(container, { items = "a", amount = 0.55, reach = 150 } = {}) {
  if (
    !container ||
    !matchMedia("(hover: hover) and (pointer: fine)").matches ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
  }

  const els = Array.from(container.querySelectorAll(items));
  let x = null;
  let frame = 0;

  // Read every position first, then write, so the browser lays out once.
  const update = () => {
    frame = 0;
    const centres = els.map((el) => {
      const r = el.getBoundingClientRect();
      return r.left + r.width / 2;
    });
    els.forEach((el, i) => {
      const near = x === null ? 0 : Math.max(0, 1 - Math.abs(x - centres[i]) / reach);
      el.style.setProperty("--scale", (1 + amount * near).toFixed(3));
    });
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const onMove = (e) => {
    x = e.clientX;
    schedule();
  };
  const onLeave = () => {
    x = null;
    schedule();
  };

  container.addEventListener("pointermove", onMove);
  container.addEventListener("pointerleave", onLeave);

  return () => {
    container.removeEventListener("pointermove", onMove);
    container.removeEventListener("pointerleave", onLeave);
    cancelAnimationFrame(frame);
    els.forEach((el) => el.style.removeProperty("--scale"));
  };
}
