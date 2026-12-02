import { binaryBackground } from "./components/binary-background.js";
import { zoomFromElement } from "./components/zoom-from-element.js";
import { slideUp } from "./components/slide-up.js";
import { fisheye } from "./components/fisheye.js";
import { explode } from "./components/explode.js";
import { dial } from "./components/dial.js";
import { namePrefix } from "./components/name-prefix.js";
import { magnify } from "./components/magnify.js";
import { pointerTrail } from "./components/pointer-trail.js";

const root = document.documentElement;
const name = document.getElementById("name");
const dock = document.querySelector(".dock");

// On phones the dock becomes a wheel you spin with your finger. Picking a
// link writes its site into the name (see below); tapping the name opens it.
dial(dock, { spacing: 40, radius: 175, size: 64, openSelected: false });

// Sliding binary rows behind everything.
// scale:   1 = normal, 2 = bigger, 0.5 = smaller
// opacity: 1 = full strength, 0.5 = half as visible
// Try binaryBackground.setScale(1.5) in the console.
window.binaryBackground = binaryBackground({ scale: 1, opacity: 0.5 });

// Entrance: start inside the blinking cursor of the name (filled with its
// colour), zoom all the way out, then the dock rises. Waits for the font so
// the layout is final. The "intro" class keeps the name perfectly still.
const font = getComputedStyle(name);
await Promise.race([
  document.fonts.load(`${font.fontWeight} ${font.fontSize} ${font.fontFamily}`),
  new Promise((r) => setTimeout(r, 3000)),
]);
const ZOOM_MS = 900;
root.classList.add("intro");
const intro = zoomFromElement(document.getElementById("top"), name.querySelector(".caret"), { duration: ZOOM_MS });
root.classList.remove("is-loading");
slideUp(dock, { distance: 140, duration: 700, delay: ZOOM_MS * 0.8 });
slideUp(document.querySelector("footer"), { distance: 60, duration: 600, delay: ZOOM_MS * 0.8 + 150 });

// Name effects switch on once the entrance has finished.
intro.then(() => {
  root.classList.remove("intro");
  fisheye(name, { maxScale: 1.6, reach: 1.3 });
  explode(name, { holdMs: 700, goneMs: 2000 });

  // Hovering a dock link writes its site in front of the name: cv.ashars_
  // On the phone wheel, picking a link does the same and the name becomes
  // the button that opens it.
  const prefix = namePrefix(name, dock.querySelectorAll(".dock-item"), {
    hover: () => !dock.classList.contains("is-dial"),
  });
  dock.addEventListener("dialselect", (e) => {
    if (e.detail.item) prefix.show(e.detail.item, { enter: true });
    else prefix.hide(true);
  });
});

// Mouse-only extras: dock icons grow near the cursor, a trail follows it.
magnify(dock, { items: ".dock-item", amount: 0.55, reach: 150 });
pointerTrail({ count: 20, ease: 0.6 });

// Cursor spotlight, and the name drifts slightly away from the cursor.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const parallax = document.querySelector(".parallax");
  const drift = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let x = 0;
  let y = 0;
  let frame = 0;

  const paint = () => {
    frame = 0;
    root.style.setProperty("--mx", x + "px");
    root.style.setProperty("--my", y + "px");
    if (drift && !root.classList.contains("intro")) {
      parallax.style.transform = `translate(${(x / innerWidth - 0.5) * -40}px, ${(y / innerHeight - 0.5) * -25}px)`;
    }
  };

  addEventListener("pointermove", (e) => {
    x = e.clientX;
    y = e.clientY;
    root.classList.add("has-pointer");
    if (!frame) frame = requestAnimationFrame(paint);
  });
  document.addEventListener("mouseout", (e) => {
    if (!e.relatedTarget) root.classList.remove("has-pointer");
  });
}
