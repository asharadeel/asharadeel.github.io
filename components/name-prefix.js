// name-prefix: puts a link's subdomain in front of some text, e.g. a link to
// cv.ashars.co.uk turns "ashars_" into "cv.ashars_". Styles live in
// index.css under "Name prefix".
//
//   const prefix = namePrefix(target, links, { text, hover, enterLabel })
//   prefix.show(link)                   // show that link's prefix
//   prefix.show(link, { enter: true })  // ...and make the text open the link
//   prefix.hide();                      // hide (after a moment)
//   prefix.hide(true);                  // hide right away
//   prefix.destroy();
//
// target     - the element the prefix is added to (as its first child)
// links      - links that show their prefix while hovered or focused
// text       - function(link) -> prefix to show
//              (default: the link's first subdomain plus a dot, "cv.")
// hover      - true/false, or a function returning it, deciding whether
//              hovering/focusing the links shows the prefix
// enterLabel - the tag shown under the text in enter mode
//
// In enter mode the whole target becomes a button: tapping it opens the link,
// and the tap doesn't reach other effects on the target (e.g. explode).

const hostname = (link) => new URL(link.href).hostname;

const subdomain = (link) => {
  try {
    const parts = hostname(link).split(".");
    return parts.length > 2 ? parts[0] + "." : "";
  } catch {
    return "";
  }
};

const make = (className, text = "") => {
  const el = document.createElement("span");
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  el.textContent = text;
  return el;
};

export function namePrefix(
  target,
  links = [],
  { text = subdomain, hover = true, enterLabel = "press here to enter" } = {}
) {
  const noop = () => {};
  if (!target) return { show: noop, hide: noop, destroy: noop };

  const outer = make("name-prefix");
  const inner = make("name-prefix-text");
  outer.append(inner);
  target.prepend(outer);

  const tag = make("name-enter", enterLabel);
  target.append(tag);

  const ariaLabel = target.getAttribute("aria-label");
  let hideTimer = 0;
  let enterLink = null;

  const setEnter = (link) => {
    enterLink = link;
    target.classList.toggle("is-enterable", !!link);
    tag.classList.toggle("is-shown", !!link);
    if (link) {
      target.setAttribute("role", "link");
      target.tabIndex = 0;
      target.setAttribute("aria-label", "Enter " + hostname(link));
    } else {
      target.removeAttribute("role");
      target.removeAttribute("tabindex");
      if (ariaLabel) target.setAttribute("aria-label", ariaLabel);
    }
  };

  const collapse = () => {
    outer.style.width = "0px";
    outer.classList.remove("is-shown");
    setEnter(null);
  };

  // By default waits a moment, so moving between neighbouring links doesn't
  // collapse it in between.
  const hide = (now = false) => {
    clearTimeout(hideTimer);
    if (now) collapse();
    else hideTimer = setTimeout(collapse, 60);
  };

  const show = (link, { enter = false } = {}) => {
    clearTimeout(hideTimer);
    const value = link ? text(link) : "";
    if (!value) return hide(true);
    inner.textContent = value;
    outer.style.width = inner.offsetWidth + "px";
    outer.classList.add("is-shown");
    setEnter(enter ? link : null);
  };

  // Enter mode: the tap opens the link instead of reaching other effects.
  const onDown = (e) => {
    if (enterLink) e.stopImmediatePropagation();
  };
  const open = () => {
    if (enterLink) location.href = enterLink.href;
  };
  const onKey = (e) => {
    if (enterLink && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      open();
    }
  };
  target.addEventListener("pointerdown", onDown, true);
  target.addEventListener("click", open);
  target.addEventListener("keydown", onKey);

  const hoverOn = typeof hover === "function" ? hover : () => hover;
  const on = (e) => hoverOn() && show(e.currentTarget);
  const off = () => hoverOn() && hide();
  const events = { pointerenter: on, focus: on, pointerleave: off, blur: off };
  const listen = (method) =>
    Array.from(links).forEach((link) => {
      for (const type in events) link[method](type, events[type]);
    });
  listen("addEventListener");

  return {
    show,
    hide,
    destroy() {
      clearTimeout(hideTimer);
      setEnter(null);
      target.removeEventListener("pointerdown", onDown, true);
      target.removeEventListener("click", open);
      target.removeEventListener("keydown", onKey);
      listen("removeEventListener");
      outer.remove();
      tag.remove();
    },
  };
}
