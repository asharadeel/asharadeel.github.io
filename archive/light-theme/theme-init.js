// Applies the saved colour theme before the page is drawn, so there's no
// flash of the wrong colours. Loaded as a normal (blocking) script in <head>.
// The switch itself is components/theme-switch.js.
(function () {
  try {
    var theme = localStorage.getItem("theme");
    if (theme && theme !== "light") document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
