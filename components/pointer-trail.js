// pointer-trail: faint copies of the mouse arrow that lag smoothly behind the
// cursor. Styles live in index.css under "Pointer trail".
//
//   pointerTrail({ count: 20, ease: 0.6, opacity: 0.28 })
//
// count   - number of copies (more = closer together = smoother line)
// ease    - how quickly each copy catches up, per 60fps frame (0-1)
// opacity - opacity of the first copy; the rest fade out towards the tail
//
// Mouse/trackpad only; off for touch screens and reduced motion. Only runs
// while the trail is moving. Returns a function that removes the effect.

const ARROW =
  '<svg viewBox="0 0 14 21" aria-hidden="true"><path d="M1 1v16.5l4.2-4 2.9 6.6 2.6-1.1-2.8-6.5h5.9z"/></svg>';
const FRAME_MS = 1000 / 60;

export function pointerTrail({ count = 20, ease = 0.6, opacity = 0.28 } = {}) {
  if (
    !matchMedia("(hover: hover) and (pointer: fine)").matches ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
  }

  const trail = Array.from({ length: count }, (_, i) => {
    const el = document.createElement("div");
    el.className = "cursor-trail";
    el.innerHTML = ARROW;
    el.style.opacity = (opacity * (1 - i / count) ** 1.8).toFixed(3);
    document.body.append(el);
    return { el, x: 0, y: 0 };
  });

  let mouse = null;
  let frame = 0;
  let last = 0;

  const step = (now) => {
    // Same feel on 60Hz and 120Hz+ screens.
    const dt = last ? Math.min(Math.max(now - last, 0), 50) / FRAME_MS : 1;
    last = now;
    const k = 1 - (1 - ease) ** dt;

    let lead = mouse;
    let moving = false;
    for (const p of trail) {
      p.x += (lead.x - p.x) * k;
      p.y += (lead.y - p.y) * k;
      p.el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;
      if (Math.abs(lead.x - p.x) > 0.01 || Math.abs(lead.y - p.y) > 0.01) moving = true;
      lead = p;
    }
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const onMove = (e) => {
    // Start the trail under the cursor instead of flying in from a corner.
    if (!mouse) trail.forEach((p) => ((p.x = e.clientX), (p.y = e.clientY)));
    mouse = { x: e.clientX, y: e.clientY };
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(step);
    }
  };
  addEventListener("pointermove", onMove);

  return () => {
    removeEventListener("pointermove", onMove);
    cancelAnimationFrame(frame);
    trail.forEach((p) => p.el.remove());
  };
}
