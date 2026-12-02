// binary-background: fills the screen behind the page with rows of binary
// that slide sideways at different speeds and opacities. Alternate rows move
// in opposite directions. Styles live in index.css under "Binary background".
//
//   const bg = binaryBackground({ scale, opacity, text, speeds, opacities })
//   bg.setScale(2);       // change size later
//   bg.setOpacity(0.3);   // change visibility later
//   bg.destroy();     // remove it
//
// scale     - size multiplier: 1 = normal, 2 = twice as big, 0.5 = half
// opacity   - overall visibility: 1 = full, 0.5 = half as visible
// text      - the string repeated along each row
//             (default: 67 as an IEEE-754 32-bit float)
// speeds    - seconds per loop, cycled across rows
// opacities - row opacities, cycled across rows
//
// Each row is two identical halves sliding by exactly one half, so the loop is
// seamless at any screen size. Rebuilds itself when the window is resized.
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

  const build = () => {
    bg.replaceChildren();
    bg.style.setProperty("--row", BASE_ROW * scale + "px");
    bg.style.setProperty("--size", BASE_SIZE * scale + "px");
    const rowH = BASE_ROW * scale;
    const chunk = BASE_CHUNK * scale;
    const rows = Math.ceil(innerHeight / rowH) + 1;
    const copies = Math.ceil(innerWidth / chunk) + 2; // per half, enough for the widest screen

    for (let r = 0; r < rows; r++) {
      const row = document.createElement("div");
      row.className = "row" + (r % 2 ? " rev" : "");
      row.style.opacity = opacities[r % opacities.length] * opacity;

      const track = document.createElement("div");
      track.className = "track";
      track.style.setProperty("--dur", speeds[r % speeds.length] * (copies / 4) + "s");
      track.style.marginLeft = -(((r * 137) % 400) * scale) + "px"; // stagger rows

      for (let i = 0; i < copies * 2; i++) {
        const span = document.createElement("span");
        span.textContent = text;
        track.append(span);
      }
      row.append(track);
      bg.append(row);
    }
  };

  build();
  let timer = 0;
  const onResize = () => {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  };
  addEventListener("resize", onResize);

  return {
    setScale(next) {
      scale = next;
      build();
    },
    setOpacity(next) {
      opacity = next;
      build();
    },
    destroy() {
      removeEventListener("resize", onResize);
      clearTimeout(timer);
      bg.remove();
    },
  };
}
