// binary-background: fills the screen behind the page with rows of binary
// that slide sideways at different speeds and opacities. Alternate rows move
// in opposite directions. Styles live in index.css under "Binary background".
//
//   const bg = binaryBackground({ scale, opacity, text, speeds, opacities })
//   bg.setScale(2);       // change size later
//   bg.setOpacity(0.3);   // change visibility later
//   bg.destroy();         // remove it
//
// scale     - size multiplier: 1 = normal, 2 = twice as big, 0.5 = half
// opacity   - overall visibility: 1 = full, 0.5 = half as visible
// text      - the string repeated along each row
//             (default: 67 as an IEEE-754 32-bit float)
// speeds    - seconds per loop, cycled across rows
// opacities - row opacities, cycled across rows
//
// Each row is two identical halves sliding by exactly one half, so the loop is
// seamless at any screen size. When the window is resized it's rebuilt, but
// only if it needs more or fewer rows or copies, so small changes (like a
// phone's address bar hiding) don't restart it.
// Motion is switched off in CSS for reduced motion.

const DEFAULT_TEXT = "0 10000101 00001100000000000000000";
const DEFAULT_SPEEDS = [40, 22, 30, 55, 26, 35, 18, 48, 28, 38, 24, 44];
const DEFAULT_OPACITIES = [1, 0.55, 0.8, 0.45, 0.9, 0.6, 0.75, 0.5, 1, 0.65, 0.85, 0.5];

const BASE_ROW = 40; // px, at scale 1
const BASE_SIZE = 22; // px, at scale 1
const BASE_CHUNK = 400; // px of row per copy of the text, at scale 1

export function binaryBackground({
  scale = 1,
  opacity = 1,
  text = DEFAULT_TEXT,
  speeds = DEFAULT_SPEEDS,
  opacities = DEFAULT_OPACITIES,
} = {}) {
  const bg = document.createElement("div");
  bg.className = "binary-bg";
  bg.setAttribute("aria-hidden", "true");
  document.body.prepend(bg);

  let built = ""; // "rows x copies" currently on screen

  const shade = () => {
    Array.from(bg.children).forEach((row, r) => {
      row.style.opacity = opacities[r % opacities.length] * opacity;
    });
  };

  const build = (force) => {
    const rows = Math.ceil(innerHeight / (BASE_ROW * scale)) + 1;
    const copies = Math.ceil(innerWidth / (BASE_CHUNK * scale)) + 2; // per half
    if (!force && built === rows + "x" + copies) return;
    built = rows + "x" + copies;

    bg.style.setProperty("--row", BASE_ROW * scale + "px");
    bg.style.setProperty("--size", BASE_SIZE * scale + "px");

    const span = document.createElement("span");
    span.textContent = text;
    const page = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      const row = document.createElement("div");
      row.className = r % 2 ? "row rev" : "row";
      const track = document.createElement("div");
      track.className = "track";
      track.style.setProperty("--dur", speeds[r % speeds.length] * (copies / 4) + "s");
      track.style.marginLeft = -((r * 137) % 400) * scale + "px"; // stagger rows
      for (let i = 0; i < copies * 2; i++) track.append(span.cloneNode(true));
      row.append(track);
      page.append(row);
    }
    bg.replaceChildren(page);
    shade();
  };

  build(true);
  let timer = 0;
  const onResize = () => {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  };
  addEventListener("resize", onResize);

  return {
    setScale(next) {
      scale = next;
      build(true);
    },
    setOpacity(next) {
      opacity = next;
      shade();
    },
    destroy() {
      removeEventListener("resize", onResize);
      clearTimeout(timer);
      bg.remove();
    },
  };
}
