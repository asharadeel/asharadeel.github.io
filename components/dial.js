// dial: turns a row of links into a wheel you spin with your finger, like a
// rotary dial. The link at the top of the wheel is selected. Swipe to spin
// (it clicks into place on each link), tap any other link to spin to it, tap
// the selected link to open it. Arrow keys spin it too.
// Styles live in index.css under "Dial".
//
//   dial(container, { media, spacing, radius, size, drop, start, openSelected })
//
// media        - only acts as a wheel when this media query matches;
//                otherwise the container is left exactly as it was
// spacing      - degrees between links around the wheel
// radius       - wheel radius in px (to the centre of each link)
// size         - link size in px
// drop         - how far below the container's bottom edge the wheel's centre sits
// start        - index of the link selected at first (default: the middle one)
// openSelected - tapping the selected link opens it (false: it does nothing,
//                so something else can do the opening)
//
// Once the person has touched the wheel, the container fires a "dialselect"
// event whenever the selection changes or settles: event.detail.item is the
// selected link (null when the wheel switches off). Until then the starting
// link isn't highlighted (the container gets "is-touched" on first use).
//
// Returns a function that removes the effect.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function dial(
  container,
  {
    media = "(max-width: 700px), (hover: none) and (pointer: coarse)",
    spacing = 40,
    radius = 175,
    size = 64,
    drop = 40,
    start = null,
    openSelected = true,
  } = {}
) {
  const items = container ? Array.from(container.querySelectorAll("a")) : [];
  if (!items.length) return () => {};

  const query = matchMedia(media);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lastIndex = items.length - 1;
  const minRot = -lastIndex * spacing;
  const degPerPx = 180 / (Math.PI * radius); // finger stays on the rim
  const indexFor = (rot) => clamp(Math.round(-rot / spacing), 0, lastIndex);

  let ring = null; // only exists while the wheel is on
  let rotation = 0;
  let target = 0;
  let selected = -1;
  let frame = 0;
  let drag = null; // { x, rot, moved, lastX, lastT, velocity }
  let suppressClick = false;
  let touched = false;

  const emit = (item) => container.dispatchEvent(new CustomEvent("dialselect", { detail: { item } }));

  const touch = () => {
    if (touched) return;
    touched = true;
    container.classList.add("is-touched");
  };

  const select = (i) => {
    if (i === selected) return;
    const first = selected < 0;
    selected = i;
    items.forEach((item, n) => item.classList.toggle("is-selected", n === i));
    if (first) return;
    if (touched) emit(items[i]);
    navigator.vibrate?.(6);
  };

  const render = () => {
    container.style.setProperty("--dial-rot", rotation + "deg");
    items.forEach((item, i) => {
      const a = i * spacing + rotation;
      const scale = 1 + 0.3 * Math.max(0, 1 - Math.abs(a) / spacing);
      item.style.transform =
        `translate(-50%, -50%) rotate(${a}deg) translateY(${-radius}px) rotate(${-a}deg) scale(${scale})`;
      item.style.opacity = Math.abs(a) > 100 ? "0" : "1";
    });
    select(indexFor(rotation));
  };

  // Ease towards the target, then settle exactly on it.
  const spin = () => {
    frame = 0;
    if (drag) return;
    const diff = target - rotation;
    if (reduce || Math.abs(diff) < 0.05) {
      rotation = target;
      render();
      if (touched) emit(items[selected]);
      return;
    }
    rotation += diff * 0.22;
    render();
    frame = requestAnimationFrame(spin);
  };

  const goTo = (i) => {
    target = -clamp(i, 0, lastIndex) * spacing;
    if (!frame) frame = requestAnimationFrame(spin);
  };

  // Drag to spin, release to snap (with a little momentum).
  const onDown = (e) => {
    if (e.button > 0) return;
    touch();
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { x: e.clientX, rot: rotation, moved: false, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
  };

  const onMove = (e) => {
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    let rot = drag.rot + dx * degPerPx;
    // Rubber-band past the first and last link.
    if (rot > 0) rot *= 0.3;
    if (rot < minRot) rot = minRot + (rot - minRot) * 0.3;
    drag.velocity = ((e.clientX - drag.lastX) * degPerPx) / Math.max(1, e.timeStamp - drag.lastT); // deg per ms
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
    rotation = rot;
    render();
  };

  const onUp = () => {
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerup", onUp);
    removeEventListener("pointercancel", onUp);
    const { moved, velocity } = drag;
    drag = null;
    if (moved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
    }
    goTo(indexFor(rotation + (moved ? velocity * 160 : 0)));
  };

  // Taps: spin another link to the top, or open the selected one.
  const onClick = (e) => {
    const i = items.indexOf(e.target.closest("a"));
    if (i < 0) return;
    if (suppressClick) return e.preventDefault();
    touch();
    if (i !== selected) {
      e.preventDefault();
      goTo(i);
    } else if (!openSelected) {
      e.preventDefault();
      emit(items[i]);
    }
  };

  const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  const onKey = (e) => {
    touch();
    if (!STEPS[e.key]) return;
    e.preventDefault();
    const i = clamp(selected + STEPS[e.key], 0, lastIndex);
    goTo(i);
    items[i].focus({ preventScroll: true });
  };

  const onFocus = (e) => {
    const i = items.indexOf(e.target.closest("a"));
    if (i >= 0 && i !== selected && !drag) goTo(i);
  };

  const enable = () => {
    if (ring) return;
    container.classList.add("is-dial");
    container.style.setProperty("--dial-r", radius + "px");
    container.style.setProperty("--dial-size", size + "px");
    container.style.setProperty("--dial-cy", container.clientHeight + drop + "px");

    ring = document.createElement("div");
    ring.className = "dial-ring";
    ring.setAttribute("aria-hidden", "true");
    container.prepend(ring);

    rotation = target = -(start ?? Math.floor(lastIndex / 2)) * spacing;
    selected = -1;
    render();

    container.addEventListener("pointerdown", onDown);
    container.addEventListener("click", onClick, true);
    container.addEventListener("keydown", onKey);
    container.addEventListener("focusin", onFocus);
  };

  const disable = () => {
    if (!ring) return;
    cancelAnimationFrame(frame);
    frame = 0;
    ring.remove();
    ring = null;
    touched = false;
    container.classList.remove("is-dial", "is-touched");
    ["--dial-r", "--dial-size", "--dial-cy", "--dial-rot"].forEach((p) => container.style.removeProperty(p));
    items.forEach((item) => {
      item.classList.remove("is-selected");
      item.style.transform = "";
      item.style.opacity = "";
    });
    container.removeEventListener("pointerdown", onDown);
    container.removeEventListener("click", onClick, true);
    container.removeEventListener("keydown", onKey);
    container.removeEventListener("focusin", onFocus);
    emit(null);
  };

  const onMedia = () => (query.matches ? enable() : disable());
  query.addEventListener("change", onMedia);
  onMedia();

  return () => {
    query.removeEventListener("change", onMedia);
    disable();
  };
}
