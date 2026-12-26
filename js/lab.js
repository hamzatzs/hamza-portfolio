/* =========================================================
   Working models for the project pages (vanilla JS, canvas 2D).
   These are small explanatory models made for this website. They
   are not the original project files or results.

   Use:  <div class="demo" data-demo="turbine"> … </div>
         data-mode="card" gives the small version without controls.
   Models: filter, gate, fire, turbine, braid, beam, clipper, washburn, newton
   ========================================================= */
(function () {
  "use strict";
  var TAU = Math.PI * 2, css = getComputedStyle(document.documentElement);
  function tone(n, f) { return (css.getPropertyValue(n).trim() || f).split(/\s+/).join(","); }
  var C = { blue: tone("--c-blue", "92 132 255"), cyan: tone("--c-cyan", "56 205 240"), violet: tone("--c-violet", "150 112 255"), warn: tone("--c-warn", "255 138 92"), text: "233,238,251", mute: "152,166,196" };
  function rgba(c, a) { return "rgba(" + c + "," + a + ")"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var FONT = '"JetBrains Mono", ui-monospace, monospace';
  var models = {};

  /* ---------- drawing helpers ---------- */
  function line(c, pts, col, w, dash) { c.strokeStyle = col; c.lineWidth = w || 1; c.setLineDash(dash || []); c.beginPath(); for (var i = 0; i < pts.length; i++) c[i ? "lineTo" : "moveTo"](pts[i][0], pts[i][1]); c.stroke(); c.setLineDash([]); }
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function circ(c, x, y, r, col, w, dash) { c.strokeStyle = col; c.lineWidth = w || 1; c.setLineDash(dash || []); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.setLineDash([]); }
  function text(c, s, x, y, col, size, align) { c.fillStyle = col || rgba(C.mute, 1); c.font = "500 " + (size || 12) + "px " + FONT; c.textAlign = align || "left"; c.fillText(s, x, y); }
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ---------- mounting ---------- */
  function mount(el) {
    var make = models[el.dataset.demo]; if (!make) return;
    var stage = el.querySelector(".demo-stage") || el, box = el.querySelector(".demo-controls"), ro = el.querySelector(".demo-readout");
    var canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", el.dataset.label || "Working model");
    stage.appendChild(canvas);
    var api = { c: c, w: 0, h: 0, full: el.dataset.mode !== "card", mouse: { x: 0, y: 0, in: false, down: false }, canvas: canvas,
      say: function (s) { if (ro && ro.textContent !== s) ro.textContent = s; },
      kick: kick,
      slider: function (name, lo, hi, step, val, fmt, cb) {
        if (!box) return null;
        var l = document.createElement("label"), t = document.createElement("span"), o = document.createElement("output"), i = document.createElement("input");
        l.className = "ctl"; t.textContent = name; i.type = "range"; i.min = lo; i.max = hi; i.step = step; i.value = val; o.textContent = fmt(+val);
        i.addEventListener("input", function () { o.textContent = fmt(+i.value); cb(+i.value); kick(); });
        l.append(t, o, i); box.append(l);
        return function (v) { i.value = v; o.textContent = fmt(+i.value); };
      },
      toggle: function (name, val, cb) {
        if (!box) return null;
        var l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
        l.className = "ctl ctl-switch"; i.type = "checkbox"; i.checked = val; i.setAttribute("role", "switch"); t.textContent = name;
        i.addEventListener("change", function () { cb(i.checked); kick(); }); l.append(i, t); box.append(l);
      },
      button: function (name, cb) {
        if (!box) return null;
        var b = document.createElement("button"); b.type = "button"; b.className = "btn btn-small"; b.textContent = name;
        b.addEventListener("click", function () { cb(); kick(); }); box.append(b); return b;
      } };
    var m = make(api), vis = false, raf = 0, last = 0, T = 0;
    function size() {
      var r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); if (!r.width) return;
      api.w = r.width; api.h = r.height; canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); c.setTransform(d, 0, 0, d, 0, 0);
      m.size && m.size(); kick();
    }
    function still() { return window.HT && window.HT.paused; }
    function frame(now) {
      raf = 0; if (!vis || document.hidden || !api.w) return;
      var dt = Math.min((now - last) / 1000, .05); last = now; if (still()) dt = 0; T += dt;
      c.clearRect(0, 0, api.w, api.h); m.draw(dt, T); if (!still()) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function at(e) { var r = canvas.getBoundingClientRect(); api.mouse.x = e.clientX - r.left; api.mouse.y = e.clientY - r.top; }
    canvas.addEventListener("pointermove", function (e) { at(e); api.mouse.in = true; m.move && m.move(); if (m.move) kick(); });
    canvas.addEventListener("pointerleave", function () { if (!api.mouse.down) api.mouse.in = false; });
    canvas.addEventListener("pointerdown", function (e) { at(e); api.mouse.down = true; if (m.down) { if (m.down() !== false) try { canvas.setPointerCapture(e.pointerId); } catch (_) {} kick(); } });
    ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { api.mouse.down = false; m.up && m.up(); }); });
    if (m.grab) canvas.style.touchAction = "pan-y";
    if (m.holding) canvas.addEventListener("touchstart", function (e) { if (m.holding()) e.preventDefault(); }, { passive: false });
    new ResizeObserver(size).observe(stage);
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; kick(); }).observe(stage);
    document.addEventListener("visibilitychange", kick); document.addEventListener("ht:motion", kick);
    if (document.fonts) document.fonts.ready.then(kick);
  }

  /* =========================================================
     Safety filter: stop when the next step would enter the
     keep-out zone, resume when the way is clear.
     ========================================================= */
  models.filter = function (A) {
    /* plan coordinates: x across, y down, both in units of the drawing width k */
    var W = [[.34, .24], [.78, .24], [.78, .53], [.34, .53]], per = [.44, .29, .44, .29], total = 1.46;
    var BASE = [.1, .44], LINK = .43, HALF = [.018, .0135], MARGIN = .012, AHEAD = .05, HOME = [.89, .56];
    var on = true, s = .1, st = "Moving", n = { off: 0, on: 0 }, trail = [], z = { x: HOME[0], y: HOME[1], r: .08, ph: 0, a: 1, held: false, free: 0, away: false };
    function at(d) { d = ((d % total) + total) % total; for (var i = 0; i < 4; i++) { if (d <= per[i]) { var a = W[i], b = W[(i + 1) % 4], k = d / per[i]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } d -= per[i]; } return W[0]; }
    function elbow(t) { var dx = t[0] - BASE[0], dy = t[1] - BASE[1], D = Math.min(Math.hypot(dx, dy), LINK * 1.999), al = Math.atan2(dy, dx) - Math.acos(D / (2 * LINK)); return [BASE[0] + Math.cos(al) * LINK, BASE[1] + Math.sin(al) * LINK]; }
    function seg(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); }
    /* clearance between the zone and the whole arm: both links and the tool */
    function gap(d, x, y) { if (z.a < .5) return 1; var t = at(d), e = elbow(t), q = [x === undefined ? z.x : x, y === undefined ? z.y : y]; return Math.min(seg(q, BASE, e) - HALF[0], seg(q, e, t) - HALF[1]) - z.r; }
    function blocked() { for (var d = .004; d <= AHEAD; d += .006) if (gap(s + d) < MARGIN) return true; return false; }
    function step(dt) {
      /* the zone: wanders in from the side, or goes where the visitor puts it */
      if (z.away) { z.a = Math.max(0, z.a - dt * 2.5); if (!z.a) { z.x = HOME[0]; z.y = HOME[1]; z.ph = 0; z.a = .5; var ok = gap(s) > MARGIN; z.a = 0; if (ok) z.away = false; } }
      else if (z.a < 1) z.a = Math.min(1, z.a + dt * 2.5);
      else if (!z.held) {
        if (z.free > 0) { z.free -= dt; if (z.free <= 0) z.away = true; }
        else { var ph = z.ph + dt * .55, x = HOME[0] - .12 + .12 * Math.cos(ph), g0 = gap(s), g1 = gap(s, x, HOME[1]); if (g1 < MARGIN && g1 < g0) z.ph = TAU - z.ph % TAU; else { z.ph = ph; z.x = x; z.y = HOME[1]; } }
      }
      /* the robot */
      var before = gap(s);
      if (on && (blocked() || before < 0)) { st = before < 0 ? "Holding still, the zone is on the arm" : "Stopped, waiting for a clear path"; return; }
      s += .28 * dt; var after = gap(s); if (before >= 0 && after < 0) n[on ? "on" : "off"]++;
      st = after < 0 ? "Inside the zone" : "Moving";
    }
    function K() { return Math.min(A.w, A.h * 1.38); }
    function P(p) { var k = K(); return [(A.w - k) / 2 + p[0] * k, A.h / 2 + (p[1] - .34) * k]; }
    function U(x, y) { var k = K(); return [(x - (A.w - k) / 2) / k, (y - A.h / 2) / k + .34]; }
    function put(x, y) { var a = U(0, 0), b = U(A.w, A.h); z.x = clamp(x, a[0] + z.r, b[0] - z.r); z.y = clamp(y, a[1] + z.r, b[1] - z.r); z.a = 1; z.away = false; }
    var sw;
    function flip() { on = !on; if (sw) sw.textContent = on ? "Switch the filter off" : "Switch the filter on"; A.kick(); }
    if (A.full) {
      A.toggle("Safety filter", true, function (v) { on = v; });
      A.button("Put the zone in the way", function () { var t = at(s + .2); put(t[0], t[1]); if (gap(s) < MARGIN) { t = at(s + .4); put(t[0], t[1]); } z.free = 5; });
      A.button("Reset counts", function () { n.off = n.on = 0; });
    } else { sw = document.createElement("button"); sw.type = "button"; sw.className = "btn btn-small on-stage"; sw.textContent = "Switch the filter off"; sw.addEventListener("click", flip); A.canvas.parentNode.appendChild(sw); }
    window.HTfilter = { step: step, put: put, gap: function () { return gap(s); }, set: function (v) { on = v; }, n: n, z: z };
    return {
      grab: true, holding: function () { return z.held; },
      down: function () { var u = U(A.mouse.x, A.mouse.y); if (Math.hypot(u[0] - z.x, u[1] - z.y) < z.r + .04) { z.held = true; z.a = 1; z.away = false; return true; } return false; },
      move: function () { var u = U(A.mouse.x, A.mouse.y); if (z.held) put(u[0], u[1]); A.canvas.style.cursor = z.held ? "grabbing" : Math.hypot(u[0] - z.x, u[1] - z.y) < z.r + .04 ? "grab" : "default"; },
      up: function () { if (z.held) { z.held = false; z.free = 5; } },
      draw: function (dt) {
        if (dt) step(dt);
        var c = A.c, k = K(), now = at(s), hot = st !== "Moving", i, d;
        for (d = Math.ceil((A.w - k) / 2 / (k * .05)) * -1; d * .05 * k < A.w; d++) line(c, [[(A.w - k) / 2 + d * .05 * k, 0], [(A.w - k) / 2 + d * .05 * k, A.h]], rgba(C.blue, .07));
        for (d = -12; d < 12; d++) line(c, [[0, A.h / 2 + d * .05 * k], [A.w, A.h / 2 + d * .05 * k]], rgba(C.blue, .07));
        line(c, [P(W[0]), P(W[1]), P(W[2]), P(W[3]), P(W[0])], rgba(C.blue, .6), 1.4, [2, 6]);
        W.forEach(function (w) { var p = P(w); circ(c, p[0], p[1], 5, rgba(C.blue, .95), 1.5); });
        /* what the filter checks next */
        if (on) { var look = []; for (d = 0; d <= AHEAD * 1.8; d += .01) look.push(P(at(s + d))); line(c, look, rgba(hot ? C.warn : C.violet, .95), 5); }
        var q = P([z.x, z.y]), R = z.r * k; c.save(); c.globalAlpha = z.a;
        c.save(); c.beginPath(); c.arc(q[0], q[1], R, 0, TAU); c.fillStyle = rgba(C.warn, hot ? .24 : .12); c.fill(); c.clip(); c.strokeStyle = rgba(C.warn, .32); c.lineWidth = 1;
        for (i = -R * 2; i < R * 2; i += 9) { c.beginPath(); c.moveTo(q[0] + i, q[1] - R); c.lineTo(q[0] + i + R * 2, q[1] + R); c.stroke(); } c.restore();
        circ(c, q[0], q[1], R, rgba(C.warn, 1), hot ? 2.4 : 1.6); c.restore();
        /* arm */
        var B = P(BASE), E = P(elbow(now)), t = P(now), arm = function (a, b, w) { c.lineCap = "round"; line(c, [a, b], "rgba(5,8,18,.55)", w + 6); line(c, [a, b], "rgb(150,164,198)", w); line(c, [a, b], "rgb(218,227,247)", w * .72); c.lineCap = "butt"; };
        dot(c, B[0], B[1], k * .05, "#0e1529"); circ(c, B[0], B[1], k * .05, rgba(C.blue, .5), 1.4);
        arm(B, E, k * HALF[0] * 2); arm(E, t, k * HALF[1] * 2);
        [[B, k * .03], [E, k * .023]].forEach(function (j) { dot(c, j[0][0], j[0][1], j[1], "#141c33"); circ(c, j[0][0], j[0][1], j[1] - 2.5, rgba(C.cyan, 1), 2); });
        if (dt) { trail.push(now); if (trail.length > 70) trail.shift(); }
        for (i = 1; i < trail.length; i++) line(c, [P(trail[i - 1]), P(trail[i])], rgba(C.cyan, i / trail.length * .7), 2);
        dot(c, t[0], t[1], k * .012 + 2, rgba(hot ? C.warn : C.cyan, 1)); circ(c, t[0], t[1], k * .02 + 3, rgba(hot ? C.warn : C.cyan, .5), 1.4);
        c.save(); c.globalAlpha = z.a; text(c, "keep out", q[0], q[1] + 4, "rgb(255,214,196)", k < 420 ? 9 : 12, "center"); c.restore();
        var lab = window.HT && window.HT.paused ? "Motion is paused" : st, fs = A.w < 420 ? 11 : 13; c.font = "500 " + fs + "px " + FONT; c.fillStyle = "rgba(6,10,24,.88)"; rrect(c, 8, 8, c.measureText(lab).width + 18, 27, 6); c.fill();
        text(c, lab, 17, 26, rgba(hot ? C.warn : C.text, 1), fs);
        if (!A.full && A.w > 520) text(c, "Drag the zone into the robot's way", A.w - 16, 26, 0, 12, "right");
        A.say("Times the robot moved into the zone: " + n.off + " with the filter off, " + n.on + " with it on.");
      }
    };
  };

  /* =========================================================
     Promotion gate: one-sided Fisher exact test at 5 %.
     ========================================================= */
  var LF = [0]; for (var i = 1; i < 200; i++) LF[i] = LF[i - 1] + Math.log(i);
  function lc(n, k) { return LF[n] - LF[k] - LF[n - k]; }
  function fisher(a, b, n) { var K = a + b, p = 0, top = Math.min(n, K); for (var x = b; x <= top; x++) if (K - x <= n) p += Math.exp(lc(n, x) + lc(n, K - x) - lc(2 * n, K)); return Math.min(1, p); }
  function pmf(n, p) { var o = []; for (var k = 0; k <= n; k++) o[k] = Math.exp(lc(n, k) + (k ? k * Math.log(p) : 0) + (n - k ? (n - k) * Math.log(1 - p) : 0)); return o; }
  function rates(p0, p1, n) { var x = pmf(n, p0), y = pmf(n, p1), g = 0, h = 0; for (var a = 0; a <= n; a++) for (var b = a + 1; b <= n; b++) { var w = x[a] * y[b]; h += w; if (fisher(a, b, n) < .05) g += w; } return { gate: g, higher: h }; }
  window.HTgate = { fisher: fisher, rates: rates };
  models.gate = function (A) {
    var p0 = .5, p1 = .5, n = 20, a = [], b = [], shown = 99, R;
    function calc() { R = rates(p0, p1, n); }
    function run() { a = []; b = []; for (var i = 0; i < n; i++) { a.push(Math.random() < p0); b.push(Math.random() < p1); } shown = window.HT && window.HT.paused ? n : 0; }
    var pc = function (v) { return Math.round(v * 100) + "%"; };
    A.slider("Current policy, true success rate", .05, .95, .05, p0, pc, function (v) { p0 = v; calc(); run(); });
    A.slider("Retrained policy, true success rate", .05, .95, .05, p1, pc, function (v) { p1 = v; calc(); run(); });
    A.slider("Test runs per policy", 5, 40, 1, n, String, function (v) { n = v; calc(); run(); });
    A.button("Run the test again", run); calc(); run();
    return { draw: function (dt) {
      var c = A.c, w = A.w, pad = 20, small = w < 520; shown = Math.min(n, shown + dt * n / .8);
      var k = Math.floor(shown), sum = function (q) { var s = 0; for (var i = 0; i < k; i++) s += q[i]; return s; }, sa = sum(a), sb = sum(b), done = k >= n;
      var cols = small ? 20 : 40, gapx = (w - pad * 2) / cols, r = Math.min(6.5, gapx * .34), rows = Math.ceil(n / cols), y = 30;
      [["Current policy", a, sa, C.mute], ["Retrained policy", b, sb, C.cyan]].forEach(function (q) {
        text(c, q[0], pad, y, rgba(C.text, 1), 12); text(c, q[2] + " of " + k + " succeeded", w - pad, y, rgba(q[3], 1), 12, "right"); y += 20;
        for (var i = 0; i < n; i++) { var x = pad + gapx * (i % cols + .5), yy = y + Math.floor(i / cols) * 18; if (i < k && q[1][i]) dot(c, x, yy, r, rgba(q[3], 1)); else circ(c, x, yy, r - .5, rgba(C.mute, i < k ? .55 : .2), 1.2); }
        y += (rows - 1) * 18 + 34;
      });
      var p = fisher(sa, sb, n), ok = done && sb > sa && p < .05;
      c.fillStyle = rgba(!done ? C.mute : ok ? C.cyan : C.warn, .12); rrect(c, pad, y - 12, w - pad * 2, 44, 8); c.fill();
      text(c, !done ? "Testing" : ok ? "Promoted" : small ? "Refused" : "Refused, the current policy stays", pad + 14, y + 15, rgba(!done ? C.mute : ok ? C.cyan : C.warn, 1), small ? 12 : 14);
      if (done) text(c, "p = " + (p < .001 ? "<0.001" : p.toFixed(3)), w - pad - 14, y + 15, rgba(C.text, 1), 12, "right"); y += 64;
      text(c, "How often would each rule replace the policy?", pad, y, rgba(C.text, 1), small ? 11 : 12); y += 24;
      [["Higher score wins", R.higher, C.violet], ["Statistical gate", R.gate, C.cyan]].forEach(function (q) {
        text(c, q[0], pad, y, rgba(C.mute, 1), 12); text(c, (q[1] * 100).toFixed(1) + "%", w - pad, y, rgba(C.text, 1), 12, "right"); y += 9;
        c.fillStyle = rgba(C.mute, .16); rrect(c, pad, y, w - pad * 2, 8, 4); c.fill(); c.fillStyle = rgba(q[2], 1); rrect(c, pad, y, Math.max(8, (w - pad * 2) * q[1]), 8, 4); c.fill(); y += 30;
      });
      A.say(p1 > p0 + .001 ? "The new policy really is better here. The gate lets it through " + pc(R.gate) + " of the time" + (R.gate > .95 ? "." : "; many more test runs generally raise that.") : "The new policy is no better here, so every promotion is a mistake. Picking the higher score makes that mistake " + pc(R.higher) + " of the time, the gate " + (R.gate * 100).toFixed(1) + "%.");
    } };
  };

  /* =========================================================
     Firefighting: sense, drive, extinguish.
     ========================================================= */
  models.fire = function (A) {
    var RANGE = .34, HALF = .42, b = { x: .3, y: .35, th: 0, v: 0 }, fires = [], drops = [], st = "Searching", idle = 1, put = 0, trail = [], target = null, turned = 0, goal = null;
    function asp() { return A.h / A.w; }
    function ang(x, y) { var e = Math.atan2(y - b.y, x - b.x) - b.th; return Math.atan2(Math.sin(e), Math.cos(e)); }
    function light(x, y) {
      if (fires.length > 4) return; var d = Math.hypot(x - b.x, y - b.y), H = asp();
      if (d < .17) { var a = d > .001 ? Math.atan2(y - b.y, x - b.x) : 0; for (var i = 0; i < 12; i++) { var q = a + i * .53, X = b.x + Math.cos(q) * .18, Y = b.y + Math.sin(q) * .18; if (X > .05 && X < .95 && Y > .05 && Y < H - .05) { x = X; y = Y; break; } } }
      fires.push({ x: x, y: y, s: 1 });
    }
    window.HTfire = { light: light, fires: fires, put: function () { return put; } };
    A.button("Light a fire", function () { light(.12 + Math.random() * .76, (.15 + Math.random() * .7) * asp()); });
    return {
      down: function () { light(clamp(A.mouse.x / A.w, .05, .95), clamp(A.mouse.y / A.w, .05, asp() - .05)); return false; },
      move: function () { A.canvas.style.cursor = "crosshair"; },
      size: function () { b.y = clamp(b.y, .1, asp() - .1); fires.forEach(function (f) { f.y = clamp(f.y, .05, asp() - .05); }); },
      draw: function (dt, T) {
        var c = A.c, W = A.w, H = asp(), e, d;
        /* sense: a fire counts only once it is inside the cone */
        if (!target && dt) fires.forEach(function (f) { d = Math.hypot(f.x - b.x, f.y - b.y); if (d < RANGE && Math.abs(ang(f.x, f.y)) < HALF && (!target || d < Math.hypot(target.x - b.x, target.y - b.y))) target = f; });
        if (!fires.length) { idle -= dt; if (idle < 0) { light(.15 + Math.random() * .7, (.2 + Math.random() * .6) * H); idle = 2.5; } } else idle = 2.5;
        if (!dt) st = "Motion is paused";
        else if (!target) {
          if (!goal) { st = "Searching"; b.v *= Math.exp(-dt * 6); b.th += dt * 1.5; turned += dt * 1.5; if (turned > TAU) { turned = 0; goal = [b.x < .5 ? .75 : .25, (.25 + Math.random() * .5) * H]; } }
          else { st = "Moving to a new search position"; e = ang(goal[0], goal[1]); b.th += clamp(e * 4, -2.6, 2.6) * dt; b.v = lerp(b.v, Math.abs(e) < .5 ? .22 : .02, 1 - Math.exp(-dt * 5)); if (Math.hypot(goal[0] - b.x, goal[1] - b.y) < .05) goal = null; }
        } else {
          goal = null; turned = 0; d = Math.hypot(target.x - b.x, target.y - b.y); e = ang(target.x, target.y); b.th += clamp(e * 4, -2.6, 2.6) * dt;
          if (d > .15) { st = "Driving to the fire"; b.v = lerp(b.v, Math.abs(e) < .6 ? .24 : .03, 1 - Math.exp(-dt * 5)); }
          else { b.v *= Math.exp(-dt * 9); if (Math.abs(e) < .12) { st = "Extinguishing"; target.s -= dt * .55; for (var k = 0; k < 3; k++) { var a = b.th + (Math.random() - .5) * .34; drops.push({ x: b.x + Math.cos(b.th) * .045, y: b.y + Math.sin(b.th) * .045, vx: Math.cos(a) * .32, vy: Math.sin(a) * .32, l: .42 }); } if (target.s <= 0) { fires.splice(fires.indexOf(target), 1); target = null; put++; } } else st = "Aiming"; }
        }
        b.x = clamp(b.x + Math.cos(b.th) * b.v * dt, .05, .95); b.y = clamp(b.y + Math.sin(b.th) * b.v * dt, .05, H - .05);
        trail.push([b.x * W, b.y * W]); if (trail.length > 160) trail.shift();
        c.strokeStyle = rgba(C.blue, .1); c.lineWidth = 1; var g = W / 16; for (var x = g; x < W; x += g) line(c, [[x, 0], [x, A.h]], rgba(C.blue, .1)); for (var y = g; y < A.h; y += g) line(c, [[0, y], [W, y]], rgba(C.blue, .1));
        line(c, trail, rgba(C.blue, .5), 1.5, [3, 5]);
        fires.forEach(function (f, i) { var q = .05 * W * (.45 + .55 * f.s), X = f.x * W, Y = f.y * W, gr = c.createRadialGradient(X, Y, 0, X, Y, q * 2.4); gr.addColorStop(0, rgba(C.warn, .4 * f.s + .1)); gr.addColorStop(1, rgba(C.warn, 0)); c.fillStyle = gr; c.fillRect(X - q * 3, Y - q * 3, q * 6, q * 6);
          for (var j = 0; j < 3; j++) { var h = q * (1.1 - j * .28) * (1 + .12 * Math.sin(T * 11 + i * 2 + j * 1.7)), ww = q * (.52 - j * .13); c.fillStyle = [rgba(C.warn, .95), "rgba(255,186,92,.95)", "rgba(255,240,205,.95)"][j]; c.beginPath(); c.moveTo(X, Y - h); c.bezierCurveTo(X + ww * 1.2, Y - h * .3, X + ww, Y + ww, X, Y + ww); c.bezierCurveTo(X - ww, Y + ww, X - ww * 1.2, Y - h * .3, X, Y - h); c.fill(); } });
        var X = b.x * W, Y = b.y * W, s = clamp(W * .03, 13, 24);
        c.save(); c.translate(X, Y); c.rotate(b.th); var cone = c.createRadialGradient(0, 0, 0, 0, 0, W * RANGE); cone.addColorStop(0, rgba(C.cyan, .34)); cone.addColorStop(1, rgba(C.cyan, 0)); c.fillStyle = cone; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, W * RANGE, -HALF, HALF); c.fill();
        c.fillStyle = "#0e1529"; [[-s * .75, -s * .95], [s * .2, -s * .95], [-s * .75, s * .6], [s * .2, s * .6]].forEach(function (p) { rrect(c, p[0], p[1], s * .62, s * .36, 2); c.fill(); });
        c.fillStyle = "rgb(208,219,242)"; rrect(c, -s, -s * .66, s * 2, s * 1.32, 5); c.fill(); c.fillStyle = "#1a2239"; rrect(c, -s * .2, -s * .14, s * 1.45, s * .28, 2); c.fill(); dot(c, 0, 0, s * .36, "#1a2239"); circ(c, 0, 0, s * .28, rgba(C.cyan, 1), 1.8); c.restore();
        for (var d = drops.length - 1; d >= 0; d--) { var p = drops[d]; p.l -= dt; if (p.l <= 0) { drops.splice(d, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; dot(c, p.x * W, p.y * W, 2, rgba(C.cyan, p.l * 2)); }
        text(c, st, 16, 24, rgba(st === "Extinguishing" ? C.cyan : C.text, 1), 12); if (!A.full) text(c, "Click or tap to light a fire", 16, A.h - 16, rgba(C.mute, 1), 11);
        A.say(st + ". Fires put out: " + put + ".");
      }
    };
  };

  /* =========================================================
     Wind turbine: P = ½ ρ A v³ Cp between cut-in and rated.
     ========================================================= */
  models.turbine = function (A) {
    var v = 8, R = 40, ang = 0, om = 0, CI = 3.5, CO = 25, CP = .42, RHO = 1.225, VR = 12, st = [], set;
    function pow(u) { if (u < CI || u > CO) return 0; return .5 * RHO * Math.PI * R * R * Math.pow(Math.min(u, VR), 3) * CP / 1e6; }
    window.HTturbine = pow;
    set = A.slider("Wind speed", 0, 30, .5, v, function (x) { return x.toFixed(1) + " m/s"; }, function (x) { v = x; });
    A.slider("Blade length", 15, 80, 1, R, function (x) { return x + " m"; }, function (x) { R = x; });
    for (var i = 0; i < 46; i++) st.push([Math.random(), Math.random(), .4 + Math.random() * .8]);
    return {
      move: function () { if (!A.full) { v = clamp(A.mouse.x / A.w * 27, 0, 27); A.canvas.style.cursor = "ew-resize"; } },
      draw: function (dt) {
        var c = A.c, wide = A.full && A.w > 560, pw = wide ? A.w * .46 : A.w, ph = A.full && !wide ? A.h * .52 : A.h;
        st.forEach(function (s) { s[0] += dt * v * .028 * s[2]; if (s[0] > 1.1) { s[0] = -.1; s[1] = Math.random(); } var x = s[0] * pw, y = s[1] * ph; line(c, [[x, y], [x + 4 + v * 2.2 * s[2], y]], rgba(C.cyan, .1 + .2 * s[2] * Math.min(1, v / 12)), 1); });
        var run = v >= CI && v <= CO, goal = run ? 7 * Math.min(v, VR) / R : 0; om = window.HT && window.HT.paused ? goal : om + (goal - om) * (1 - Math.exp(-dt * 1.6)); ang += om * dt;
        var cx = pw / 2, cy = ph * .43, L = Math.min(pw * .36, ph * .37) * lerp(.62, 1, (R - 15) / 65), g = c.createLinearGradient(cx - 9, 0, cx + 9, 0); g.addColorStop(0, "#d8e1f5"); g.addColorStop(1, "#6d7b9e");
        c.fillStyle = g; c.beginPath(); c.moveTo(cx - 4, cy); c.lineTo(cx + 4, cy); c.lineTo(cx + 9, ph - 14); c.lineTo(cx - 9, ph - 14); c.fill(); line(c, [[cx - L, ph - 14], [cx + L, ph - 14]], rgba(C.blue, .5), 1);
        /* rotor seen from the side and slightly ahead, facing the wind */
        var SQ = .36, nx = L * .3; c.fillStyle = "rgb(168,181,212)"; rrect(c, cx - 6, cy - 7, nx + 10, 14, 6); c.fill();
        c.save(); c.translate(cx - 7, cy); c.scale(SQ, 1); circ(c, 0, 0, L, rgba(C.blue, .5), 1.4, [2, 6]); c.restore();
        for (var b = 0; b < 3; b++) { c.save(); c.translate(cx - 7, cy); c.scale(SQ, 1); c.rotate(ang + b * TAU / 3); var f = v > CO ? .35 : 1; c.fillStyle = "rgb(224,232,250)"; c.beginPath(); c.moveTo(-3, 0); c.bezierCurveTo(-3 - L * .075 * f, -L * .18, -L * .035 * f, -L * .5, -1, -L); c.lineTo(1, -L); c.bezierCurveTo(L * .012, -L * .6, 4, -L * .2, 3, 0); c.fill(); c.restore(); }
        c.save(); c.translate(cx - 9, cy); c.scale(.8, 1); dot(c, 0, 0, 8, "#141c33"); circ(c, 0, 0, 6, rgba(C.cyan, 1), 2); c.restore();
        var P = pow(v), mode = v < CI ? "Below cut-in" : v > CO ? "Stopped for safety" : v >= VR ? "Rated power" : "Generating";
        if (!A.full) { text(c, mode, 16, 24, rgba(C.text, 1), 12); text(c, v.toFixed(1) + " m/s, " + P.toFixed(2) + " MW", 16, A.h - 16, rgba(C.mute, 1), 11); return; }
        var x0 = wide ? pw + 52 : 56, x1 = A.w - 24, y0 = wide ? 44 : ph + 34, y1 = A.h - 48, top = pow(VR) * 1.12, X = function (u) { return lerp(x0, x1, u / 30); }, Y = function (p) { return lerp(y1, y0, p / top); };
        line(c, [[x0, y0 - 8], [x0, y1], [x1, y1]], rgba(C.mute, .5), 1);[0, 10, 20, 30].forEach(function (u) { text(c, u, X(u), y1 + 18, 0, 11, "center"); }); text(c, "wind, m/s", (x0 + x1) / 2, y1 + 34, 0, 11, "center"); text(c, "power, MW", x0 + 8, y0, 0, 11); text(c, pow(VR).toFixed(1), x0 - 8, Y(pow(VR)) + 4, 0, 11, "right");
        var pts = []; for (var u = 0; u <= 30; u += .1) pts.push([X(u), Y(pow(u))]); line(c, pts, rgba(C.blue, 1), 2.2); line(c, [[X(v), y1], [X(v), Y(P)]], rgba(C.cyan, .6), 1, [3, 4]); dot(c, X(v), Y(P), 6, rgba(C.cyan, 1));
        A.say(mode + ": " + P.toFixed(2) + " MW at " + v.toFixed(1) + " m/s, rotor at " + (om * 60 / TAU).toFixed(1) + " rpm.");
      }
    };
  };

  /* =========================================================
     Rope braider: two sets of carriers weave round a ring.
     ========================================================= */
  models.braid = function (A) {
    var N = 16, take = 1, T = 0, speed = 1, om = .55, set;
    function angle() { return Math.atan(1 / take); }
    A.slider("Carriers", 12, 24, 4, N, String, function (x) { N = x; });
    A.slider("Take-up speed against carrier speed", .5, 1.5, .05, take, function (x) { return x.toFixed(2); }, function (x) { take = x; });
    return {
      move: function () { if (!A.full) speed = lerp(.3, 3, clamp(A.mouse.x / A.w, 0, 1)); },
      draw: function (dt) {
        if (!A.mouse.in && !A.full) speed = lerp(speed, 1, .05); T += dt * om * speed;
        var c = A.c, wide = A.full && A.w > 560, pw = wide ? A.w * .6 : A.w, ph = A.full && !wide ? A.h * .64 : A.h, cx = pw / 2, cy = ph / 2, R = Math.min(pw, ph) * .37, a = R * Math.min(.17, 2.2 / N), off = TAU / N, h = N / 2;
        var rA = function (t) { return R + a * Math.sin(h * t); }, rB = function (t) { return R - a * Math.sin(h * t); };
        [rA, rB].forEach(function (f, i) { var p = []; for (var k = 0; k <= 360; k++) { var t = k / 360 * TAU; p.push([cx + f(t) * Math.cos(t), cy + f(t) * Math.sin(t)]); } line(c, p, rgba(C.mute, .3), Math.max(3, a * .3)); line(c, p, "#0a1124", 1.4); });
        for (var g = 0; g < N; g++) { var tg = (g + .5) / N * TAU; circ(c, cx + R * Math.cos(tg), cy + R * Math.sin(tg), a * .55, rgba(C.blue, .25), 1); }
        var car = []; for (var i = 0; i < h; i++) { var ta = T + i * TAU / h, tb = -T + i * TAU / h + off; car.push([ta, rA(ta), C.cyan], [tb, rB(tb), C.violet]); }
        var core = R * .13;
        car.forEach(function (k) { line(c, [[cx + k[1] * Math.cos(k[0]), cy + k[1] * Math.sin(k[0])], [cx + core * Math.cos(k[0]), cy + core * Math.sin(k[0])]], rgba(k[2], .75), 1.6); });
        c.fillStyle = "#0a1124"; c.beginPath(); c.arc(cx, cy, core, 0, TAU); c.fill(); circ(c, cx, cy, core, rgba(C.text, .9), 2);
        car.forEach(function (k) { var x = cx + k[1] * Math.cos(k[0]), y = cy + k[1] * Math.sin(k[0]), r = Math.max(4, Math.min(a * .55, 11)); dot(c, x, y, r + 2, "#0a1124"); dot(c, x, y, r, rgba(k[2], 1)); dot(c, x, y, r * .35, "#0a1124"); });
        if (!A.full) { text(c, "Maypole braider, " + N + " carriers", 16, 24, rgba(C.text, 1), 12); text(c, window.matchMedia("(any-hover: hover)").matches ? "Hover to change speed" : "Tap across to change speed", 16, A.h - 16, 0, 11); return; }
        /* the braid it lays: two helix families, over and under */
        var rc = wide ? Math.min(A.w * .115, 62) : Math.min(A.h * .1, 40), bx = wide ? pw + (A.w - pw) / 2 : 0, len = wide ? A.h : A.w, tan = take, up = T * rc * take, w = Math.max(3, TAU * rc / N * Math.cos(angle()) * .86);
        c.save(); if (!wide) { c.translate(0, ph + (A.h - ph) / 2); c.rotate(-Math.PI / 2); bx = 0; c.translate(0, 0); }
        var Y0 = wide ? 0 : 0;
        function strand(dir, ph0, col, sel) {
          var seg = []; function flush() { if (seg.length > 1) { line(c, seg, "#070b18", w + 2.5); line(c, seg, rgba(col, 1), w); } seg = []; }
          for (var y = -20; y <= len + 20; y += 3) { var th = ph0 + dir * ((y + up) / (rc * tan)), ct = Math.cos(th), ok = ct > -.3 && (!sel || Math.sin(h * th) * (dir > 0 ? 1 : -1) > 0); if (ok) seg.push([bx + rc * Math.sin(th), Y0 + y]); else flush(); } flush();
        }
        c.fillStyle = "#070b18"; c.fillRect(bx - rc, -5, rc * 2, len + 10); c.beginPath(); c.rect(bx - rc, -5, rc * 2, len + 10); c.clip();
        for (var s = 0; s < h; s++) strand(1, s * TAU / h, C.cyan); for (s = 0; s < h; s++) strand(-1, s * TAU / h + off, C.violet); for (s = 0; s < h; s++) strand(1, s * TAU / h, C.cyan, true);
        var sh = c.createLinearGradient(bx - rc, 0, bx + rc, 0); sh.addColorStop(0, "rgba(5,8,20,.85)"); sh.addColorStop(.35, "rgba(5,8,20,0)"); sh.addColorStop(.65, "rgba(5,8,20,0)"); sh.addColorStop(1, "rgba(5,8,20,.85)"); c.globalCompositeOperation = "source-atop"; c.fillStyle = sh; c.fillRect(bx - rc - w, -5, rc * 2 + w * 2, len + 10); c.restore();
        A.say("Braid angle: " + Math.round(angle() * 180 / Math.PI) + "° from the rope axis. Pulling the rope away faster lays a longer, flatter braid.");
      }
    };
  };

  /* =========================================================
     Course projects
     ========================================================= */
  /* cantilever: Euler-Bernoulli, point load. Steel strip 30 × 10 mm, 1 m, EI = 525 N m² */
  function beamY(x, a, P) { var EI = 525; return x <= a ? P * x * x * (3 * a - x) / (6 * EI) : P * a * a * (3 * x - a) / (6 * EI); }
  window.HTbeam = beamY;
  models.beam = function (A) {
    var a = .8, P = 60, s = 0;
    A.slider("Load", 0, 100, 1, P, function (x) { return x + " N"; }, function (x) { P = x; });
    A.slider("Position along the beam", .1, 1, .01, a, function (x) { return x.toFixed(2) + " m"; }, function (x) { a = x; });
    function X(x) { return 44 + x * (A.w - 84); }
    return { grab: "x", down: function () { return true; }, move: function () { A.canvas.style.cursor = "ew-resize"; if (A.mouse.down) a = clamp((A.mouse.x - 44) / (A.w - 84), .1, 1); },
      draw: function (dt) {
        s = dt ? lerp(s, P, 1 - Math.exp(-dt * 9)) : P; var c = A.c, y0 = A.h * .3, k = A.h * 3.2, top = [], bot = [], i;
        for (i = 0; i <= 60; i++) { var x = i / 60, y = y0 + beamY(x, a, s) * k; top.push([X(x), y - 5]); bot.unshift([X(x), y + 5]); }
        for (i = 0; i < 9; i++) line(c, [[44, y0 - 40 + i * 10], [34, y0 - 32 + i * 10]], rgba(C.mute, .6)); line(c, [[44, y0 - 44], [44, y0 + 44]], rgba(C.text, .9), 2);
        line(c, [[44, y0], [X(1), y0]], rgba(C.mute, .4), 1, [3, 5]);
        var g = c.createLinearGradient(44, 0, X(a), 0), m = clamp(s * a / 100, 0, 1); g.addColorStop(0, "rgb(" + [lerp(150, 255, m), lerp(170, 138, m), lerp(220, 92, m)].map(Math.round) + ")"); g.addColorStop(1, "rgb(150,170,220)");
        c.fillStyle = g; c.beginPath(); top.concat(bot).forEach(function (p, i) { c[i ? "lineTo" : "moveTo"](p[0], p[1]); }); c.fill();
        var ly = y0 + beamY(a, a, s) * k - 6, len = 14 + s * .32; line(c, [[X(a), ly - len], [X(a), ly]], rgba(C.cyan, 1), 2.4); c.fillStyle = rgba(C.cyan, 1); c.beginPath(); c.moveTo(X(a), ly); c.lineTo(X(a) - 6, ly - 10); c.lineTo(X(a) + 6, ly - 10); c.fill();
        var my = A.h * .78, mh = A.h * .16 * s * a / 100; c.fillStyle = rgba(C.violet, .28); c.beginPath(); c.moveTo(X(0), my); c.lineTo(X(0), my + mh); c.lineTo(X(a), my); c.fill(); line(c, [[X(0), my + mh], [X(a), my], [X(1), my]], rgba(C.violet, 1), 1.8); line(c, [[X(0), my], [X(1), my]], rgba(C.mute, .4)); text(c, "bending moment", X(1), my - 8, 0, 11, "right");
        A.say("Tip moves " + (beamY(1, a, P) * 1000).toFixed(1) + " mm. Peak bending stress at the wall: " + Math.round(P * a * .005 / 2.5e-9 / 1e6) + " MPa.");
      } };
  };
  /* clipper: ideal diodes, 5 V sine */
  models.clipper = function (A) {
    var hi = 2.5, lo = 2.5, T = 0;
    A.slider("Upper limit", .5, 5, .1, hi, function (x) { return "+" + x.toFixed(1) + " V"; }, function (x) { hi = x; });
    A.slider("Lower limit", .5, 5, .1, lo, function (x) { return "\u2212" + x.toFixed(1) + " V"; }, function (x) { lo = x; });
    return { draw: function (dt) {
      T += dt; var c = A.c, w = A.w, h = A.h, m = h / 2, k = h * .078, a = [], b = [];
      for (var i = 0; i <= 10; i++) line(c, [[i * w / 10, 0], [i * w / 10, h]], rgba(C.blue, .1)); for (i = -5; i <= 5; i++) line(c, [[0, m + i * k], [w, m + i * k]], rgba(C.blue, i ? .1 : .4));
      for (var x = 0; x <= w; x += 2) { var v = 5 * Math.sin(x / w * TAU * 2.2 - T * 2.4); a.push([x, m - v * k]); b.push([x, m - clamp(v, -lo, hi) * k]); }
      line(c, [[0, m - hi * k], [w, m - hi * k]], rgba(C.violet, .7), 1, [5, 5]); line(c, [[0, m + lo * k], [w, m + lo * k]], rgba(C.violet, .7), 1, [5, 5]);
      line(c, a, rgba(C.mute, .65), 1.4); line(c, b, rgba(C.cyan, .22), 8); line(c, b, rgba(C.cyan, 1), 2.4); text(c, "input ±5 V", 12, 20, rgba(C.mute, 1), 11); text(c, "output", w - 12, 20, rgba(C.cyan, 1), 11, "right");
      A.say("The output follows the input until a diode conducts, then holds at +" + hi.toFixed(1) + " V or \u2212" + lo.toFixed(1) + " V.");
    } };
  };
  /* Lucas-Washburn: L² = γ r cosθ t / 2μ, water, θ = 20° */
  function wash(r, t) { return Math.sqrt(.072 * r * Math.cos(20 * Math.PI / 180) * t / (2 * .001)); }
  window.HTwash = wash;
  models.washburn = function (A) {
    var r = 20, t = 0;
    A.slider("Pore radius", 2, 50, 1, r, function (x) { return x + " µm"; }, function (x) { r = x; t = 0; });
    A.button("Start again", function () { t = 0; });
    return { draw: function (dt) {
      t += dt; if (t > 11.5) t = 0; var tt = window.HT && window.HT.paused ? 10 : Math.min(t, 10), c = A.c, L = wash(r * 1e-6, tt), max = wash(50e-6, 10) * 1.05, x0 = 48, x1 = A.w - 20, y = A.h * .2, hh = lerp(8, 26, r / 50), X = function (l) { return lerp(x0, x1, l / max); };
      c.fillStyle = rgba(C.cyan, .85); rrect(c, 12, y - 24, x0 - 14, 48, 6); c.fill(); c.fillStyle = rgba(C.mute, .16); c.fillRect(x0 - 2, y - hh / 2, x1 - x0 + 2, hh);
      c.fillStyle = rgba(C.cyan, .85); c.beginPath(); c.moveTo(x0 - 4, y - hh / 2); c.lineTo(X(L) + 3, y - hh / 2); c.quadraticCurveTo(X(L) - hh * .35, y, X(L) + 3, y + hh / 2); c.lineTo(x0 - 4, y + hh / 2); c.fill();
      var y0 = A.h * .42, y1 = A.h - 34, Tx = function (q) { return lerp(x0, x1, q / 10); }, Ly = function (l) { return lerp(y1, y0, l / max); }; line(c, [[x0, y0], [x0, y1], [x1, y1]], rgba(C.mute, .5)); text(c, "distance", x0 + 8, y0 + 8, 0, 11); text(c, "10 s", x1, y1 + 18, 0, 11, "right"); text(c, "0", x0, y1 + 18, 0, 11, "center");
      var full = [], done = []; for (var q = 0; q <= 10; q += .1) { full.push([Tx(q), Ly(wash(r * 1e-6, q))]); if (q <= tt) done.push([Tx(q), Ly(wash(r * 1e-6, q))]); } line(c, full, rgba(C.mute, .4), 1.2, [3, 5]); line(c, done, rgba(C.cyan, 1), 2.4); dot(c, Tx(tt), Ly(L), 5, rgba(C.cyan, 1));
      A.say("Water has travelled " + (L * 1000).toFixed(0) + " mm after " + tt.toFixed(1) + " s. Four times the time gives twice the distance.");
    } };
  };
  /* Newton's method on x³ − 2x − 5 */
  models.newton = function (A) {
    var f = function (x) { return x * x * x - 2 * x - 5; }, d = function (x) { return 3 * x * x - 2; }, pts = [], start = 3.4, t = 0;
    function go(x) { start = x; pts = [x]; for (var i = 0; i < 500; i++) { var n = pts[i] - f(pts[i]) / d(pts[i]); pts.push(n); if (Math.abs(n - pts[i]) < 1e-9 || !isFinite(n)) break; } t = 0; }
    A.slider("First guess", -3, 4, .05, start, function (x) { return x.toFixed(2); }, go); go(start);
    window.HTnewton = function () { return pts; };
    return { down: function () { go(clamp(lerp(-3, 4, A.mouse.x / A.w), -3, 4)); return false; }, move: function () { A.canvas.style.cursor = "crosshair"; },
      draw: function (dt) {
        var N = pts.length - 1, ok = Math.abs(f(pts[N])) < 1e-6; t += dt * Math.max(1.1, N / 9); if (window.HT && window.HT.paused) t = 1e4; var c = A.c, X = function (x) { return (x + 3) / 7 * A.w; }, Y = function (y) { return A.h * .62 - y * A.h / 62; }, cu = [];
        line(c, [[0, Y(0)], [A.w, Y(0)]], rgba(C.mute, .5)); for (var x = -3; x <= 4; x += .04) cu.push([X(x), Y(f(x))]); line(c, cu, rgba(C.blue, 1), 2.2);
        var k = Math.min(Math.floor(t), N - 1); for (var i = Math.max(0, k - 5); i <= k; i++) { var a = pts[i], b = pts[i + 1], al = i === k ? 1 : .35; if (Math.abs(b) > 50) continue; line(c, [[X(a), Y(0)], [X(a), Y(f(a))]], rgba(C.mute, al), 1, [3, 4]); line(c, [[X(a), Y(f(a))], [X(b), Y(0)]], rgba(C.violet, al), 1.8); dot(c, X(a), Y(f(a)), 4, rgba(C.violet, al)); dot(c, X(b), Y(0), 4, rgba(C.cyan, al)); }
        text(c, "x³ − 2x − 5", 12, 20, rgba(C.text, 1), 12); A.say("Step " + (k + 1) + " of " + N + ": x = " + pts[k + 1].toFixed(6) + ". " + (k + 1 < N ? N > 12 ? "The flat parts of the curve keep throwing it far away." : "" : ok ? "It has settled on the root, 2.094551." : "It has not settled; this first guess is a bad one."));
      } };
  };

  function boot() { document.querySelectorAll("[data-demo]").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
