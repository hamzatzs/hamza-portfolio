/* Navigation, motion switch, photo slots, skills filter. No dependencies. */
(function () {
  "use strict";
  var cfg = window.SITE_CONFIG || {}, root = document.body.dataset.root || "", D = document;
  var $$ = function (s, p) { return Array.prototype.slice.call((p || D).querySelectorAll(s)); };

  /* ---------- links from config ---------- */
  $$('[data-link="github"]').forEach(function (el) { if (!cfg.github) { el.hidden = true; return; } var a = el.tagName === "A" ? el : el.querySelector("a"); if (a) a.href = cfg.github; });
  $$("[data-repo]").forEach(function (el) { var u = cfg.repos && cfg.repos[el.dataset.repo]; if (u) { el.href = u; el.hidden = false; } });
  $$("[data-status]").forEach(function (el) { if (cfg.status) { el.textContent = cfg.status; el.hidden = false; } });

  /* ---------- photo slots ---------- */
  var showSlots = /[?&]slots\b/.test(location.search);
  $$("[data-img]").forEach(function (el) {
    var f = cfg.images && cfg.images[el.dataset.img];
    if (f) { var i = new Image(); i.alt = el.dataset.alt || ""; i.loading = "lazy"; i.decoding = "async"; i.src = root + "assets/images/" + f; el.insertBefore(i, el.firstChild); el.hidden = false; }
    else if (showSlots) { var s = D.createElement("p"); s.className = "slot"; s.textContent = (el.dataset.alt || "") + " (" + el.dataset.img + ")"; el.insertBefore(s, el.firstChild); el.hidden = false; }
  });
  $$("[data-gallery]").forEach(function (g) { if (!g.querySelector("[data-img]:not([hidden])")) g.hidden = true; });

  /* ---------- motion switch ---------- */
  $$("[data-motion]").forEach(function (b) {
    function paint() { b.setAttribute("aria-pressed", String(window.HT.paused)); b.querySelector("span").textContent = window.HT.paused ? "Play motion" : "Pause motion"; }
    b.addEventListener("click", function () { window.HT.set(!window.HT.paused); }); D.addEventListener("ht:motion", paint); paint();
  });

  /* ---------- header + menu ---------- */
  var head = D.querySelector(".site-header"), tog = D.querySelector(".nav-toggle"), links = D.getElementById("nav-links");
  function menu(open) { if (!tog) return; tog.setAttribute("aria-expanded", String(open)); tog.setAttribute("aria-label", open ? "Close menu" : "Open menu"); links.classList.toggle("is-open", open); }
  if (tog) {
    tog.addEventListener("click", function () { menu(tog.getAttribute("aria-expanded") !== "true"); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && tog.getAttribute("aria-expanded") === "true") { menu(false); tog.focus(); } });
    window.matchMedia("(min-width: 901px)").addEventListener("change", function () { menu(false); });
  }
  function scrolled() { if (head) head.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", scrolled, { passive: true }); scrolled();

  /* ---------- current section ---------- */
  function spy(sel) {
    var as = $$(sel), ts = as.map(function (a) { return D.getElementById((a.getAttribute("href") || "").split("#")[1]); });
    if (!ts.some(Boolean)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var i = ts.indexOf(e.target); if (e.isIntersecting) as.forEach(function (a, j) { if (j === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); else as[i].removeAttribute("aria-current"); }); }, { rootMargin: "-40% 0px -55% 0px" });
    ts.forEach(function (t) { if (t) io.observe(t); });
  }
  spy('.nav-links a[href^="#"]'); spy(".toc a");

  /* ---------- skills: pick a place, see what was used there (and the reverse) ---------- */
  var sk = D.getElementById("skill-map");
  if (sk) {
    var places = $$("[data-place]", sk), chips = $$("[data-used]", sk), note = sk.querySelector("[data-note]"), sel = null;
    var used = function (c) { return c.dataset.used ? c.dataset.used.split(" ") : []; };
    var name = {}; places.forEach(function (p) { name[p.dataset.place] = p.textContent.trim(); });
    function paint() {
      sk.classList.toggle("has-pick", !!sel); var n = 0;
      places.forEach(function (p) { var on = sel && (sel.place ? p.dataset.place === sel.place : used(sel.chip).indexOf(p.dataset.place) > -1); p.classList.toggle("is-on", !!on); p.setAttribute("aria-pressed", String(!!(sel && sel.place === p.dataset.place))); });
      chips.forEach(function (c) { var on = sel && (sel.place ? used(c).indexOf(sel.place) > -1 : c === sel.chip); if (on) n++; c.classList.toggle("is-on", !!on); c.setAttribute("aria-pressed", String(!!(sel && sel.chip === c))); });
      if (!sel) note.textContent = "Pick a project or employer to see what I used there, or pick a skill to see where it was used.";
      else if (sel.place) note.textContent = name[sel.place] + ": " + n + " of these skills.";
      else { var u = used(sel.chip); note.textContent = sel.chip.textContent.trim() + (u.length ? ": " + u.map(function (k) { return name[k]; }).join(", ") + "." : ": on my CV, but not linked to a project or job on this page."); }
    }
    places.forEach(function (p) { p.addEventListener("click", function () { sel = sel && sel.place === p.dataset.place ? null : { place: p.dataset.place }; paint(); }); });
    chips.forEach(function (c) { c.addEventListener("click", function () { sel = sel && sel.chip === c ? null : { chip: c }; paint(); }); });
    paint();
  }

  /* ---------- gentle reveal ---------- */
  if (!window.HT.paused && "IntersectionObserver" in window) {
    var els = $$(".section-title, .project, .mini, .role, .edu li, .areas li, .lead li, .doc section");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add("is-in"); setTimeout(function () { e.target.classList.remove("rv", "is-in"); }, 900); }); }, { rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("rv"); io.observe(el); } });
  }
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
