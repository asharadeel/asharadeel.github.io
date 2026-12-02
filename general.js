import { binaryBackground } from "./components/binary-background.js";
import { zoomFromElement } from "./components/zoom-from-element.js";
import { slideUp } from "./components/slide-up.js";
import { fisheye } from "./components/fisheye.js";
import { explode } from "./components/explode.js";
import { dial } from "./components/dial.js";
import { namePrefix } from "./components/name-prefix.js";

const root = document.documentElement;
const name = document.getElementById("name");

// On phones the dock becomes a wheel you spin with your finger. Picking a
// link writes its site into the name (see below); tapping the name opens it.
const dock = document.querySelector(".dock");
dial(dock, { spacing: 40, radius: 175, size: 64, label: false, openSelected: false });

// Sliding binary rows behind everything.
// scale:   1 = normal, 2 = bigger, 0.5 = smaller
// opacity: 1 = full strength, 0.5 = half as visible
const background = binaryBackground({ scale: 1, opacity: 0.5 });
window.binaryBackground = background; // try binaryBackground.setScale(1.5) in the console

// Entrance: start inside the blinking cursor of the name (solid black), zoom
// all the way out, then the dock rises. Waits for the font so layout is final.
// The "intro" class keeps the name perfectly still while it runs.
const nameFont = getComputedStyle(name);
await Promise.race([
  document.fonts.load(`${nameFont.fontWeight} ${nameFont.fontSize} ${nameFont.fontFamily}`),
  new Promise((r) => setTimeout(r, 3000)),
]);
const ZOOM_MS = 900;
root.classList.add("intro");
const intro = zoomFromElement(document.getElementById("top"), name.querySelector(".caret"), { duration: ZOOM_MS });
root.classList.remove("is-loading");
slideUp(document.querySelector(".dock"), { distance: 140, duration: 700, delay: ZOOM_MS * 0.8 });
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

(function () {
  var root = document.documentElement;
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!finePointer) return;

  // Cursor spotlight + name drifts slightly away from the cursor.
  var parallax = document.querySelector(".parallax");
  window.addEventListener("pointermove", function (e) {
    root.style.setProperty("--mx", e.clientX + "px");
    root.style.setProperty("--my", e.clientY + "px");
    root.classList.add("has-pointer");
    if (!reduceMotion && !root.classList.contains("intro")) {
      var dx = e.clientX / innerWidth - 0.5;
      var dy = e.clientY / innerHeight - 0.5;
      parallax.style.transform = "translate(" + dx * -40 + "px, " + dy * -25 + "px)";
    }
  });
  document.addEventListener("mouseout", function (e) {
    if (!e.relatedTarget) root.classList.remove("has-pointer");
  });

  if (reduceMotion) return;

  // Dock magnification: icons grow the closer the cursor is.
  var dock = document.querySelector(".dock");
  var items = Array.from(dock.querySelectorAll(".dock-item"));
  dock.addEventListener("pointermove", function (e) {
    items.forEach(function (item) {
      var r = item.getBoundingClientRect();
      var distance = Math.abs(e.clientX - (r.left + r.width / 2));
      var scale = 1 + 0.55 * Math.max(0, 1 - distance / 150);
      item.style.setProperty("--scale", scale.toFixed(3));
    });
  });
  dock.addEventListener("pointerleave", function () {
    items.forEach(function (item) {
      item.style.setProperty("--scale", 1);
    });
  });

  // Pointer trail: faint copies of the arrow that lag smoothly behind the cursor.
  var TRAIL_COUNT = 20; // more copies = closer together = smoother line
  var EASE = 0.6;       // how quickly each copy catches up (per 60fps frame)
  var arrow =
    '<svg viewBox="0 0 14 21" aria-hidden="true">' +
    '<path d="M1 1v16.5l4.2-4 2.9 6.6 2.6-1.1-2.8-6.5h5.9z"/>' +
    "</svg>";
  var mouse = null;
  var trail = [];
  for (var i = 0; i < TRAIL_COUNT; i++) {
    var el = document.createElement("div");
    el.className = "cursor-trail";
    el.innerHTML = arrow;
    // Fade out gradually towards the tail.
    el.style.opacity = (0.28 * Math.pow(1 - i / TRAIL_COUNT, 1.8)).toFixed(3);
    document.body.appendChild(el);
    trail.push({ el: el, x: 0, y: 0 });
  }

  window.addEventListener("pointermove", function (e) {
    if (!mouse) {
      // Start the trail under the cursor instead of flying in from a corner.
      trail.forEach(function (p) {
        p.x = e.clientX;
        p.y = e.clientY;
      });
    }
    mouse = { x: e.clientX, y: e.clientY };
  });

  var last = performance.now();
  (function follow(now) {
    now = now || last;
    // Same feel on 60Hz and 120Hz+ screens.
    var dt = Math.min(now - last, 50) / (1000 / 60);
    last = now;
    var k = 1 - Math.pow(1 - EASE, dt);

    if (mouse) {
      var leadX = mouse.x;
      var leadY = mouse.y;
      trail.forEach(function (p) {
        p.x += (leadX - p.x) * k;
        p.y += (leadY - p.y) * k;
        p.el.style.transform = "translate3d(" + p.x.toFixed(2) + "px, " + p.y.toFixed(2) + "px, 0)";
        leadX = p.x;
        leadY = p.y;
      });
    }
    requestAnimationFrame(follow);
  })();
})();
