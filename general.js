(function () {
  var root = document.documentElement;
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Split each label title into letters so they can animate in one by one.
  document.querySelectorAll(".tip-title").forEach(function (el) {
    var text = el.textContent;
    el.textContent = "";
    Array.from(text).forEach(function (ch, i) {
      var span = document.createElement("span");
      span.textContent = ch;
      span.style.setProperty("--i", i);
      el.appendChild(span);
    });
  });

  if (!finePointer) return;

  // Cursor spotlight + name drifts slightly away from the cursor.
  var parallax = document.querySelector(".parallax");
  window.addEventListener("pointermove", function (e) {
    root.style.setProperty("--mx", e.clientX + "px");
    root.style.setProperty("--my", e.clientY + "px");
    root.classList.add("has-pointer");
    if (!reduceMotion) {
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
