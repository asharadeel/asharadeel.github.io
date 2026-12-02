# Light theme (parked)

The site now uses the dark theme only. This folder keeps the old light theme
and the Light / Dark switch so they can be brought back later. Nothing here is
loaded by the site.

| File | What it is |
|---|---|
| `light-theme.css` | Light theme colours (cream page, ink text, coral buttons) and the switch's styles |
| `theme-switch.js` | Component that adds the Light / Dark pill (top right) and remembers the choice |
| `theme-init.js` | Tiny script for `<head>` that applies the saved theme before the page draws |

## Bringing it back

1. Copy the contents of `light-theme.css` into the top of `index.css`, after the `:root` block.
2. Move `theme-switch.js` back into `components/`.
3. Move `theme-init.js` back to the project root and add it to `<head>` in `index.html`,
   just before the stylesheet:
   ```html
   <script src="theme-init.js"></script>
   ```
4. In `general.js`, import and turn on the switch, listing both themes (dark first, as it's
   now the default):
   ```js
   import { themeSwitch } from "./components/theme-switch.js";
   themeSwitch({ themes: [{ id: "dark", label: "Dark" }, { id: "light", label: "Light" }] });
   ```
5. The white glow on the name is built for a dark background. For the light theme, turn it
   off by adding this to `index.css`:
   ```css
   :root[data-theme="light"] #name { animation: float 7s ease-in-out infinite; filter: none; }
   :root[data-theme="light"] #name .caret { animation: caret-blink 1.05s steps(1, end) infinite; }
   ```
6. `theme-init.js` treats `"light"` as the default. If dark stays the default, change the
   check in it to `theme !== "dark"`.
