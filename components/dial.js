// dial: turns a row of links into a wheel you spin with your finger, like a
// rotary dial. The link at the top of the wheel is selected; its name shows
// in the middle of the wheel. Swipe to spin (it clicks into place on each
// link), tap the selected link to open it, tap any other link to spin to it.
// Arrow keys spin it too. Styles live in index.css under "Dial".
//
//   dial(container, { media, spacing, radius, size, drop, start, label, openSelected })
//
// media   - only acts as a wheel when this media query matches; otherwise the
//           container is left exactly as it was
// spacing - degrees between links around the wheel
// radius  - wheel radius in px (to the centre of each link)
// size    - link size in px
// drop    - how far below the container's bottom edge the wheel's centre sits
// start   - index of the link selected at first (default: the middle one)
// label   - show the selected link's name in the middle of the wheel
// openSelected - tapping the selected link opens it (false: it does nothing,
//           so something else can do the opening)
//
// Once the person has touched the wheel, the container fires a "dialselect"
// event whenever the selection changes or settles: event.detail.item is the
// selected link (null when the wheel switches off). Until then the starting
// link isn't highlighted (the container gets "is-touched" on first use).
//
// Each link's label comes from its aria-label, split at the first comma:
// "CV, cv.ashars.co.uk" -> title "CV", subtitle "cv.ashars.co.uk".
// Returns a function that removes the effect.

export function dial(
  container,
  {
    media = "(max-width: 700px), (hover: none) and (pointer: coarse)",
    spacing = 40,
    radius = 175,
    size = 64,
    drop = 40,
    start = null,
    label: showLabel = true,
    openSelected = true,
  } = {}
) {
  if (!container) return () => {};
  const items = Array.from(container.querySelectorAll("a"));
  if (!items.length) return () => {};

  const query = matchMedia(media);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minRot = -(items.length - 1) * spacing;
  const maxRot = 0;
  const degPerPx = 180 / (Math.PI * radius); // finger stays on the rim

  let active = false;
  let ring = null;
  let label = null;
  let rotation = 0;
  let target = 0;
  let selected = -1;
  let frame = 0;
  let drag = null; // { x, rot, moved, lastX, lastT, velocity }
  let suppressClick = false;
  let touched = false;

  const emit = (item) => {
    if (touched || !item) container.dispatchEvent(new CustomEvent("dialselect", { detail: { item } }));
  };
  const touch = () => {
    if (touched) return;
    touched = true;
    container.classList.add("is-touched");
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const indexFor = (rot) => clamp(Math.round(-rot / spacing), 0, items.length - 1);

  const labelParts = (item) => {
    const text = item.getAttribute("aria-label") || item.textContent.trim();
    const cut = text.indexOf(",");
    return cut < 0 ? [text, ""] : [text.slice(0, cut).trim(), text.slice(cut + 1).trim()];
  };

  const select = (i) => {
    if (i === selected) return;
    const first = selected < 0;
    selected = i;
    items.forEach((item, n) => item.classList.toggle("is-selected", n === i));
    if (!first) emit(items[i]);
    if (label) {
      const [title, sub] = labelParts(items[i]);
      label.querySelector(".dial-label-title").textContent = title;
      label.querySelector(".dial-label-sub").textContent = sub;
    }
    if (!first) {
      navigator.vibrate?.(6);
      if (label && !reduce) {
        label.animate(
          [
            { opacity: 0, transform: "translate(-50%, 6px)" },
            { opacity: 1, transform: "translate(-50%, 0)" },
          ],
          { duration: 220, easing: "ease-out" }
        );
      }
    }
  };

  const render = () => {
    container.style.setProperty("--dial-rot", rotation + "deg");
    items.forEach((item, i) => {
      const a = i * spacing + rotation;
      const near = Math.max(0, 1 - Math.abs(a) / spacing);
      const scale = 1 + 0.3 * near;
      item.style.transform =
        `translate(-50%, -50%) rotate(${a}deg) translateY(${-radius}px) rotate(${-a}deg) scale(${scale})`;
      item.style.opacity = Math.abs(a) > 100 ? "0" : "1";
    });
    select(indexFor(rotation));
  };

  const animate = () => {
    frame = 0;
    if (drag) return;
    const diff = target - rotation;
    if (reduce || Math.abs(diff) < 0.05) {
      rotation = target;
      render();
      emit(items[selected]);
      return;
    }
    rotation += diff * 0.22;
    render();
    frame = requestAnimationFrame(animate);
  };

  const goTo = (i) => {
    target = -clamp(i, 0, items.length - 1) * spacing;
    if (!frame) frame = requestAnimationFrame(animate);
  };

  // Pointer handling: drag to spin, release to snap (with a little momentum).
  const onDown = (e) => {
    if (e.button > 0) return;
    touch();
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { x: e.clientX, rot: rotation, moved: false, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    let rot = drag.rot + dx * degPerPx;
    // Rubber-band past the first and last link.
    if (rot > maxRot) rot = maxRot + (rot - maxRot) * 0.3;
    if (rot < minRot) rot = minRot + (rot - minRot) * 0.3;
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.velocity = ((e.clientX - drag.lastX) * degPerPx) / dt; // deg per ms
    drag.lastX = e.clientX;
    drag.lastT = e.timeStamp;
    rotation = rot;
    render();
  };

  const onUp = () => {
    if (!drag) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    const { moved, velocity } = drag;
    drag = null;
    if (moved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
      goTo(indexFor(rotation + velocity * 160));
    } else {
      goTo(indexFor(rotation));
    }
  };

  // Taps: open the selected link, or spin another link to the top.
  const onClick = (e) => {
    const item = e.target.closest("a");
    if (!item || !items.includes(item)) return;
    if (suppressClick) {
      e.preventDefault();
      return;
    }
    touch();
    const i = items.indexOf(item);
    if (i !== selected) {
      e.preventDefault();
      goTo(i);
    } else if (!openSelected) {
      e.preventDefault();
      emit(item);
    }
  };

  const onKey = (e) => {
    touch();
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      goTo(selected + 1);
      items[Math.min(selected + 1, items.length - 1)].focus({ preventScroll: true });
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      goTo(selected - 1);
      items[Math.max(selected - 1, 0)].focus({ preventScroll: true });
    }
  };

  const onFocus = (e) => {
    const i = items.indexOf(e.target.closest("a"));
    if (i >= 0 && i !== selected && !drag) goTo(i);
  };

  const enable = () => {
    if (active) return;
    active = true;
    container.classList.add("is-dial");
    container.style.setProperty("--dial-r", radius + "px");
    container.style.setProperty("--dial-size", size + "px");
    container.style.setProperty("--dial-cy", container.clientHeight + drop + "px");

    ring = document.createElement("div");
    ring.className = "dial-ring";
    ring.setAttribute("aria-hidden", "true");
    container.prepend(ring);
    if (showLabel) {
      label = document.createElement("div");
      label.className = "dial-label";
      label.setAttribute("aria-hidden", "true");
      label.innerHTML = '<span class="dial-label-title"></span><span class="dial-label-sub"></span>';
      container.append(label);
    }

    const first = start ?? Math.floor((items.length - 1) / 2);
    rotation = target = -first * spacing;
    selected = -1;
    render();

    container.addEventListener("pointerdown", onDown);
    container.addEventListener("click", onClick, true);
    container.addEventListener("keydown", onKey);
    container.addEventListener("focusin", onFocus);
  };

  const disable = () => {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    frame = 0;
    container.classList.remove("is-dial", "is-touched");
    touched = false;
    ["--dial-r", "--dial-size", "--dial-cy", "--dial-rot"].forEach((p) => container.style.removeProperty(p));
    ring?.remove();
    label?.remove();
    label = null;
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
