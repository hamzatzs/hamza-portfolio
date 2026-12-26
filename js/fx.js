/* =========================================================
   Pointer effects. Decoration only; the site works without them.
   1. Tiles: a colour flash on entry, then a light that follows the pointer
   2. Background: a field of short lines that turns round the pointer
      and passes a wave outwards when you click
   Settings: "POINTER EFFECTS" in css/style.css. To remove, delete the
   fx.js script line in the HTML pages.
   ========================================================= */
(function () {
  "use strict";
  var HT = window.HT, css = getComputedStyle(document.documentElement);
  function tone(n) { return css.getPropertyValue(n).trim().split(/\s+/).join(","); }
  var ptr = { x: -9999, y: -9999, on: false };

  /* tiles are the cards; "soft" tiles are plain rows that light up the same way */
  /* React to real mouse or touchpad movement, not to what the device says its main pointer is:
     laptops with a touch screen often report "touch" even while a mouse is in use. */
  var mouse = function (e) { return e.pointerType !== "touch"; };
  document.querySelectorAll(".tile, .areas li, .lines > li, .skills > div").forEach(function (t) {
    var ready = false;
    var layers = [], timer = 0;
    function setup() {
    function layer(cls, parent, first) { var s = document.createElement("span"); s.className = cls; s.setAttribute("aria-hidden", "true"); if (first) parent.insertBefore(s, parent.firstChild); else parent.appendChild(s); layers.push(s); }
    if (!t.classList.contains("tile")) t.classList.add("soft");
    layer("spot", t, true);                                              // light behind the text
    t.querySelectorAll(".demo-stage").forEach(function (d) { layer("spot over", d); });   // and on top of the model
    layer("ring", t);                                                    // bright edge near the pointer
    ready = true; }
    function pos(e) { layers.forEach(function (s) { var r = s.getBoundingClientRect(); s.style.setProperty("--mx", e.clientX - r.left + "px"); s.style.setProperty("--my", e.clientY - r.top + "px"); }); }
    t.addEventListener("pointermove", function (e) { if (mouse(e) && ready) pos(e); }, { passive: true });
    t.addEventListener("pointerenter", function (e) { if (!mouse(e)) return; if (!ready) setup(); pos(e); if (HT.paused) return; t.classList.remove("is-flash"); void t.offsetWidth; t.classList.add("is-flash"); clearTimeout(timer); timer = setTimeout(function () { t.classList.remove("is-flash"); }, 1100); });
  });

  var cv = document.querySelector(".field"); if (!cv) return;
  var c = cv.getContext("2d"), W, H, S = 46, D = Math.min(window.devicePixelRatio || 1, 1.5), raf = 0, waves = [], T = 0, last = 0, B = tone("--c-blue"), Y = tone("--c-cyan"), V = tone("--c-violet"), k = 0, R = 230;
  var hero = document.querySelector(".hero");
  function size() { W = window.innerWidth; H = window.innerHeight; cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0); go(); }
  function covered() { return hero && hero.getBoundingClientRect().bottom > H * .98; }
  function draw(now) {
    raf = 0; if (document.hidden) return; var dt = Math.min((now - last) / 1000, .05); last = now; if (!HT.paused) T += dt;
    c.clearRect(0, 0, W, H); if (covered()) return;
    k += ((ptr.on ? 1 : 0) - k) * (HT.paused ? 1 : .08); waves = waves.filter(function (w) { return now - w.t < 1500; });
    var oy = -(window.scrollY * .35 % S), row0 = Math.floor(window.scrollY * .35 / S), lit = []; c.lineWidth = 1; c.strokeStyle = "rgba(" + B + ",.27)"; c.beginPath();
    for (var y = oy, j = 0; y < H + S; y += S, j++) for (var x = S / 2; x < W; x += S) {
      var yy = (row0 + j) * S, a = Math.sin(x * .0031 + T * .17) * 1.5 + Math.cos(yy * .0037 - T * .13) * 1.5, l = 5, g = 0, dx = x - ptr.x, dy = y - ptr.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < R && k > .01) { g = 1 - d / R; g = g * g * (3 - 2 * g) * k; var ta = Math.atan2(dy, dx) + Math.PI / 2, da = Math.atan2(Math.sin(2 * (ta - a)), Math.cos(2 * (ta - a))) / 2; a += da * Math.min(1, g * 1.8); }
      for (var i = 0; i < waves.length; i++) { var w = waves[i], age = (now - w.t) / 1500, q = 1 - Math.abs(Math.hypot(x - w.x, y - w.y) - age * 800) / 80; if (q > 0) g = Math.max(g, q * (1 - age)); }
      l += g * 8; var cx = Math.cos(a) * l, cy = Math.sin(a) * l;
      if (g > .06) lit.push(x, y, cx, cy, g); else { c.moveTo(x - cx, y - cy); c.lineTo(x + cx, y + cy); }
    }
    c.stroke(); c.lineWidth = 1.6; c.lineCap = "round";
    for (i = 0; i < lit.length; i += 5) { var e = lit[i + 4]; c.strokeStyle = "rgba(" + (e > .55 ? Y : e > .25 ? B : V) + "," + (.16 + e * .6).toFixed(2) + ")"; c.beginPath(); c.moveTo(lit[i] - lit[i + 2], lit[i + 1] - lit[i + 3]); c.lineTo(lit[i] + lit[i + 2], lit[i + 1] + lit[i + 3]); c.stroke(); }
    if (!HT.paused) go();
  }
  function go() { if (!raf) raf = requestAnimationFrame(draw); }
  window.addEventListener("resize", size); window.addEventListener("scroll", go, { passive: true }); document.addEventListener("visibilitychange", go); document.addEventListener("ht:motion", go);
  window.addEventListener("pointermove", function (e) { if (!mouse(e)) { ptr.on = false; return; } ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; go(); }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { ptr.on = false; go(); });
  window.addEventListener("pointerdown", function (e) { if (HT.paused) return; waves.push({ x: e.clientX, y: e.clientY, t: performance.now() }); go(); }, { passive: true });
  size();
})();
