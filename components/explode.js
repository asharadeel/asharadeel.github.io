// explode: press (or press and hold) the text and the letters start to
// jitter, then burst apart. After a pause they float back up from below the
// screen like balloons and settle into place.
//
//   explode(element, { holdMs: 700, minJitterMs: 250, goneMs: 2000 })
//
// holdMs      - holding this long triggers the explosion on its own
// minJitterMs - a quick tap still shakes for at least this long first
// goneMs      - how long the letters stay gone before floating back
//
// Works with mouse and touch; off for reduced motion.
// Returns a function that removes the effect.

import { splitText } from "./split-text.js";

const rand = (n) => (Math.random() * 2 - 1) * n;

export function explode(el, { holdMs = 700, minJitterMs = 250, goneMs = 2000 } = {}) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  const chars = splitText(el);
  el.style.userSelect = "none";
  el.style.webkitUserSelect = "none";
  el.style.touchAction = "none";

  let state = "idle"; // idle -> charging -> gone -> returning -> idle
  let pressedAt = 0;
  let jitterFrame = 0;
  let timer = 0;

  // Flying letters would otherwise make the page scrollable for a moment.
  const lockScroll = (on) => {
    document.documentElement.style.overflow = on ? "hidden" : "";
  };

  const jitter = (now) => {
    const power = Math.min((now - pressedAt) / holdMs, 1);
    const amp = 1 + power * 7;
    chars.forEach(({ inner }) => {
      inner.style.transform = `translate(${rand(amp)}px, ${rand(amp)}px) rotate(${rand(power * 10)}deg)`;
    });
    jitterFrame = requestAnimationFrame(jitter);
  };

  const press = (e) => {
    if (state !== "idle" || e.button > 0) return;
    state = "charging";
    pressedAt = performance.now();
    el.setPointerCapture?.(e.pointerId);
    jitterFrame = requestAnimationFrame(jitter);
    timer = setTimeout(burst, holdMs);
  };

  const release = () => {
    if (state !== "charging") return;
    clearTimeout(timer);
    timer = setTimeout(burst, Math.max(0, minJitterMs - (performance.now() - pressedAt)));
  };

  const burst = () => {
    if (state !== "charging") return;
    state = "gone";
    clearTimeout(timer);
    cancelAnimationFrame(jitterFrame);
    lockScroll(true);

    const far = Math.max(innerWidth, innerHeight);
    const out = chars.map(({ inner }) => {
      const start = inner.style.transform || "none";
      inner.style.transform = "";
      const angle = Math.random() * Math.PI * 2;
      const dist = far * (0.35 + Math.random() * 0.5);
      return inner.animate(
        [
          { transform: start, opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) rotate(${rand(540)}deg) scale(${0.3 + Math.random()})`,
            opacity: 0,
          },
        ],
        { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.12,.75,.3,1)", fill: "forwards" }
      );
    });

    Promise.all(out.map((a) => a.finished)).then(() => {
      timer = setTimeout(() => floatBack(out), goneMs);
    });
  };

  const floatBack = (previous) => {
    state = "returning";
    const back = chars.map(({ outer, inner }, i) => {
      const r = outer.getBoundingClientRect();
      const below = innerHeight - r.top + r.height * 1.2; // start just off the bottom edge
      const sway = (14 + Math.random() * 24) * (Math.random() < 0.5 ? -1 : 1);
      return inner.animate(
        [
          { offset: 0, transform: `translate(${sway}px, ${below}px) rotate(${-sway / 3}deg)` },
          { offset: 0.4, transform: `translate(${-sway}px, ${below * 0.5}px) rotate(${sway / 4}deg)` },
          { offset: 0.7, transform: `translate(${sway * 0.5}px, ${below * 0.15}px) rotate(${-sway / 6}deg)` },
          { offset: 0.88, transform: `translate(${-sway * 0.15}px, -8px) rotate(${sway / 12}deg)` },
          { offset: 1, transform: "translate(0, 0) rotate(0deg)" },
        ],
        { duration: 1900 + Math.random() * 600, delay: i * 110, easing: "cubic-bezier(.3,.55,.35,1)", fill: "backwards" }
      );
    });
    previous.forEach((a) => a.cancel());

    Promise.all(back.map((a) => a.finished)).then(() => {
      lockScroll(false);
      state = "idle";
    });
  };

  const noMenu = (e) => e.preventDefault(); // stop long-press menus on touch

  el.addEventListener("pointerdown", press);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("lostpointercapture", release);
  el.addEventListener("contextmenu", noMenu);

  return () => {
    el.removeEventListener("pointerdown", press);
    el.removeEventListener("pointerup", release);
    el.removeEventListener("pointercancel", release);
    el.removeEventListener("lostpointercapture", release);
    el.removeEventListener("contextmenu", noMenu);
    clearTimeout(timer);
    cancelAnimationFrame(jitterFrame);
  };
}
