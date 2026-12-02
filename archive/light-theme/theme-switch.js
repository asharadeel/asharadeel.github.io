// theme-switch: a pill of buttons (top right by default) for flipping between
// colour themes. Sets data-theme on <html> and remembers the choice.
// Styles live in index.css under "Theme switch"; each theme's colours are
// defined there as :root[data-theme="..."] blocks.
//
//   themeSwitch({ themes, storageKey, label })
//
// themes     - [{ id, label }]; the first one is the default
// storageKey - localStorage key used to remember the choice
// label      - accessible name for the group
//
// Pair with theme-init.js in <head> so a saved theme applies before the
// page is drawn (no flash of the wrong colours).
// Returns { set(id), destroy() }.

export function themeSwitch({
  themes = [
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" },
  ],
  storageKey = "theme",
  label = "Colour theme",
} = {}) {
  const root = document.documentElement;

  const wrap = document.createElement("div");
  wrap.className = "theme-switch";
  wrap.setAttribute("role", "group");
  wrap.setAttribute("aria-label", label);

  const buttons = themes.map((theme) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = theme.label;
    b.dataset.theme = theme.id;
    b.addEventListener("click", () => set(theme.id));
    wrap.append(b);
    return b;
  });

  function set(id) {
    if (!themes.some((t) => t.id === id)) id = themes[0].id;
    if (id === themes[0].id) delete root.dataset.theme;
    else root.dataset.theme = id;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === id)));
    try {
      localStorage.setItem(storageKey, id);
    } catch (e) {}
  }

  set(root.dataset.theme || themes[0].id);
  document.body.append(wrap);

  return {
    set,
    destroy() {
      wrap.remove();
    },
  };
}
