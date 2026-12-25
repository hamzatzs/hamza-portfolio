/* =========================================================
   Hero: a robot work cell.
   Autonomous  picks loose parts from the floor and files them in
               a six-slot rack; when the rack is full it clears it.
   Interactive click the floor to drop a part, move the pointer to
               lead the gripper, drag to look around.
   Kinematics  base yaw + shoulder + elbow, closed-form inverse
               kinematics; the wrist keeps the gripper vertical.
   Source file. The site loads the bundled copy in js/3d/.
   ========================================================= */
import {
  Group, Mesh, ExtrudeGeometry, Shape, CylinderGeometry, BoxGeometry, TorusGeometry, RingGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, CanvasTexture,
  Vector3, Vector2, Raycaster, Plane, DoubleSide, MathUtils, SRGBColorSpace
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeScene, cssColor } from "./common.js";

const host = document.getElementById("cell");
if (host) { try { init(); } catch (err) { host.classList.add("no-gl"); } }

function init() {
  const S = makeScene(host, "3D robot arm sorting parts into a rack. Click the floor to drop a new part, move the pointer to lead the gripper, drag to look around.",
    { fov: 30, dist: 3.55, az: .62, el: .42, target: [0, .3, 0] });
  const { scene, view, canvas, camera } = S;
  const CYAN = cssColor("--c-cyan", "56 205 240"), BLUE = cssColor("--c-blue", "92 132 255"), VIOLET = cssColor("--c-violet", "150 112 255");

  /* ---------- materials ---------- */
  const shell = new MeshPhysicalMaterial({ color: 0xd5def2, metalness: .1, roughness: .34, clearcoat: .7, clearcoatRoughness: .25 });
  const dark = new MeshStandardMaterial({ color: 0x1a2239, metalness: .75, roughness: .38 });
  const steel = new MeshStandardMaterial({ color: 0x8e9cba, metalness: 1, roughness: .28 });
  const lit = new MeshBasicMaterial({ color: CYAN });
  const cast = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = cast(new Mesh(geo, mat)); m.position.set(x, y, z); p.add(m); return m; };

  function linkGeo(len, r0, r1, depth) {
    const s = new Shape();
    s.moveTo(0, -r0);
    s.bezierCurveTo(len * .3, -r0 * .82, len * .7, -r1 * .82, len, -r1);
    s.absarc(len, 0, r1, -Math.PI / 2, Math.PI / 2, false);
    s.bezierCurveTo(len * .7, r1 * .82, len * .3, r0 * .82, 0, r0);
    s.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5, false);
    const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .018, bevelSize: .014, bevelSegments: 4, curveSegments: 28 });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  const drum = (r, w) => { const g = new CylinderGeometry(r, r, w, 48); g.rotateX(Math.PI / 2); return g; };
  function joint(p, r, w) {
    add(p, drum(r, w), dark);
    for (const s of [1, -1]) {
      add(p, drum(r * .78, .012), steel, 0, 0, s * (w / 2 + .004));
      const t = new Mesh(new TorusGeometry(r * .9, .0045, 10, 56), lit); t.position.z = s * (w / 2 + .002); p.add(t);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(p, drum(.006, .008), dark, Math.cos(a) * r * .55, Math.sin(a) * r * .55, s * (w / 2 + .012)); }
    }
  }

  /* ---------- floor: a polar chart that fades out ---------- */
  const tex = document.createElement("canvas"); tex.width = tex.height = 1024;
  (function drawFloor() {
    const c = tex.getContext("2d"), M = 512, px = 1024 / 3.6;
    const line = (a) => `rgba(140,170,255,${a})`;
    for (let r = .2; r < 1.75; r += .1) {
      const major = Math.abs((r * 10) % 5) < .01 || Math.abs((r * 10) % 5 - 5) < .01;
      c.strokeStyle = line(Math.max(0, (major ? .42 : .15) * (1 - r / 1.75))); c.lineWidth = major ? 1.6 : 1;
      c.beginPath(); c.arc(M, M, r * px, 0, 7); c.stroke();
    }
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * Math.PI * 2, big = i % 6 === 0;
      const g = c.createRadialGradient(M, M, .22 * px, M, M, 1.7 * px);
      g.addColorStop(0, line(big ? .3 : 0)); g.addColorStop(.55, line(big ? .14 : .05)); g.addColorStop(1, line(0));
      c.strokeStyle = g; c.lineWidth = 1; c.beginPath();
      c.moveTo(M + Math.cos(a) * .24 * px, M + Math.sin(a) * .24 * px); c.lineTo(M + Math.cos(a) * 1.7 * px, M + Math.sin(a) * 1.7 * px); c.stroke();
    }
    c.strokeStyle = "rgba(56,205,240,.55)"; c.lineWidth = 2; c.setLineDash([3, 9]);
    for (const r of [.34, .92]) { c.beginPath(); c.arc(M, M, r * px, 0, 7); c.stroke(); }
  })();
  const ft = new CanvasTexture(tex); ft.colorSpace = SRGBColorSpace; ft.anisotropy = 8;
  const chart = new Mesh(new PlaneGeometry(3.6, 3.6), new MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false }));
  chart.rotation.x = -Math.PI / 2; scene.add(chart);
  const shade = new Mesh(new PlaneGeometry(6, 6), new ShadowMaterial({ opacity: .55, color: 0x01030a }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = .001; shade.receiveShadow = true; scene.add(shade);

  /* ---------- the arm ---------- */
  const BASE = .1, H0 = .36, L1 = .56, L2 = .46, LW = .19;
  add(scene, new CylinderGeometry(.2, .225, BASE * .55, 64), dark, 0, BASE * .275, 0);
  add(scene, new CylinderGeometry(.165, .19, BASE * .45, 64), shell, 0, BASE * .775, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(scene, new CylinderGeometry(.009, .009, .012, 6), steel, Math.cos(a) * .2, BASE * .58, Math.sin(a) * .2); }
  const ring = new Mesh(new TorusGeometry(.166, .005, 10, 72), lit); ring.rotation.x = Math.PI / 2; ring.position.y = BASE + .001; scene.add(ring);

  const yaw = new Group(); yaw.position.y = BASE; scene.add(yaw);
  add(yaw, new CylinderGeometry(.115, .15, H0 - BASE - .1, 48), shell, 0, (H0 - BASE - .1) / 2, 0);
  for (const s of [1, -1]) add(yaw, new RoundedBoxGeometry(.17, .22, .045, 4, .02), shell, 0, H0 - BASE - .05, s * .105);
  const shoulder = new Group(); shoulder.position.y = H0 - BASE; yaw.add(shoulder);
  joint(shoulder, .095, .27);
  add(shoulder, linkGeo(L1, .078, .06, .1), shell);
  add(shoulder, new RoundedBoxGeometry(L1 * .5, .035, .112, 3, .012), dark, L1 * .5, 0, .012);
  const cable = add(shoulder, new CylinderGeometry(.011, .011, L1 * .74, 12), dark, L1 * .5, .078, 0); cable.rotation.z = Math.PI / 2;

  const elbow = new Group(); elbow.position.x = L1; shoulder.add(elbow);
  joint(elbow, .07, .2);
  add(elbow, linkGeo(L2, .054, .042, .075), shell);
  add(elbow, new RoundedBoxGeometry(L2 * .5, .024, .086, 3, .01), dark, L2 * .52, 0, .01);

  const wrist = new Group(); wrist.position.x = L2; elbow.add(wrist);
  joint(wrist, .047, .14);
  const flange = add(wrist, new CylinderGeometry(.036, .042, .05, 40), steel, .06, 0, 0); flange.rotation.z = -Math.PI / 2;
  add(wrist, new RoundedBoxGeometry(.05, .075, .165, 4, .012), shell, .105, 0, 0);
  const fingers = [1, -1].map((s) => {
    const f = new Group(); wrist.add(f);
    add(f, new RoundedBoxGeometry(.085, .036, .016, 3, .005), dark, LW - .024, 0, 0);
    add(f, new BoxGeometry(.034, .03, .004), lit, LW + .001, 0, -s * .0085);
    f.userData.s = s; return f;
  });

  /* ---------- rack: six slots on two arcs ---------- */
  const CUBE = .08, slots = [];
  const RACK = .5;                                   // direction of the rack, radians
  for (const r of [.58, .74]) for (const k of [-1, 0, 1]) {
    const a = RACK + k * (.17 * .66 / r);
    const g = new Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.y = -a; scene.add(g);
    add(g, new RoundedBoxGeometry(CUBE + .036, .012, CUBE + .036, 3, .005), dark, 0, .006, 0);
    const o = new Mesh(new RingGeometry(.012, .017, 32), new MeshBasicMaterial({ color: VIOLET, side: DoubleSide })); o.rotation.x = -Math.PI / 2; o.position.y = .0135; g.add(o);
    slots.push({ x: g.position.x, z: g.position.z, part: null });
  }

  /* ---------- parts ---------- */
  const partGeo = new RoundedBoxGeometry(CUBE, CUBE, CUBE, 4, .009);
  const parts = [], MAX = 6;
  const partMat = (c) => new MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .32, roughness: .3, clearcoat: .6 });
  const mats = [partMat(CYAN), partMat(BLUE), partMat(VIOLET)];
  function spawn(x, z, drop) {
    const m = cast(new Mesh(partGeo, mats[parts.length % 3]));
    m.position.set(x, CUBE / 2 + (drop ? .55 : 0), z); m.rotation.y = Math.atan2(-z, x);
    scene.add(m);
    const p = { m, vy: 0, falling: !!drop, slot: null };
    parts.push(p); return p;
  }
  const clearOf = (x, z, me) => parts.every((p) => p === me || Math.hypot(p.m.position.x - x, p.m.position.z - z) > .15) &&
    slots.every((s) => Math.hypot(s.x - x, s.z - z) > .16);
  function freeSpot() {
    for (let i = 0; i < 80; i++) {
      const a = RACK + .75 + Math.random() * 3.6, r = .46 + Math.random() * .38, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (clearOf(x, z)) return { x, z };
    }
    return { x: -.6, z: .2 };
  }
  spawn(-.12, .66); spawn(-.55, .4); spawn(-.6, -.25);

  /* ---------- kinematics ---------- */
  const q = { yaw: -.9, sh: 1.2, el: -1.8, wr: 0 }, tip = new Vector3(.4, .42, .42);
  const DMIN = Math.abs(L1 - L2) + .06, DMAX = L1 + L2 - .015;
  function pose(dt, grip) {
    const r = Math.hypot(tip.x, tip.z), h = tip.y + LW - H0;
    const d = MathUtils.clamp(Math.hypot(r, h), DMIN, DMAX);
    const A = Math.acos(MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const B = Math.acos(MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    q.yaw = Math.atan2(-tip.z, tip.x); q.sh = Math.atan2(h, r) + A; q.el = B - Math.PI; q.wr = -Math.PI / 2 - q.sh - q.el;
    yaw.rotation.y = q.yaw; shoulder.rotation.z = q.sh; elbow.rotation.z = q.el; wrist.rotation.z = q.wr;
    fingers.forEach((f) => { f.position.z = f.userData.s * grip; });
  }

  /* moves are planned in cylindrical coordinates, so the arm swings round its base instead of through it */
  const cyl = (v) => ({ a: Math.atan2(v.z, v.x), r: Math.hypot(v.x, v.z), y: v.y });
  const OPEN = .068, SHUT = CUBE / 2 + .0085, SAFE = .27;
  let grip = OPEN, gripGoal = OPEN, held = null, job = null, plan = [], step = 0, u = 0, from = cyl(tip), clearing = false, label = "Waiting for a part";

  function nextJob() {
    const loose = parts.filter((p) => p.slot === null && !p.falling && p !== held);
    const filed = parts.filter((p) => p.slot !== null);
    if (clearing && !filed.length) clearing = false;
    if (!clearing && !loose.length && !parts.some((p) => p.falling)) clearing = filed.length > 0;
    let p, to;
    if (clearing && filed.length) { p = filed[filed.length - 1]; const f = freeSpot(); to = { x: f.x, z: f.z, y: CUBE / 2, slot: null }; }
    else if (loose.length) {
      p = loose.reduce((a, b) => tip.distanceToSquared(a.m.position) < tip.distanceToSquared(b.m.position) ? a : b);
      const i = slots.findIndex((s) => !s.part); if (i < 0) return;
      to = { x: slots[i].x, z: slots[i].z, y: CUBE / 2 + .012, slot: i };
    } else return;
    job = { p, to };
    const P = p.m.position, at = (o, y) => ({ a: Math.atan2(o.z, o.x), r: Math.hypot(o.x, o.z), y });
    plan = [
      { to: at(P, SAFE), t: "Reaching for a part" }, { to: at(P, P.y - .004), t: "Lowering" }, { grip: SHUT, t: "Gripping" },
      { to: at(P, SAFE + .04), t: "Lifting" }, { to: at(to, SAFE + .04), t: clearing ? "Clearing the rack" : "Carrying to the rack" },
      { to: at(to, to.y - .004), t: "Placing" }, { grip: OPEN, t: "Releasing" }, { to: at(to, SAFE), t: "Backing off" }
    ];
    step = 0; u = 0; from = cyl(tip);
  }
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function auto(dt) {
    if (!plan.length) { nextJob(); if (!plan.length) { label = "Waiting for a part"; return; } }
    const s = plan[step]; label = s.t;
    if (s.grip !== undefined) { gripGoal = s.grip; u += dt / .34; }
    else {
      const da = wrap(s.to.a - from.a), dr = s.to.r - from.r, dy = s.to.y - from.y;
      const len = Math.hypot(da * .62, dr, dy);
      u += dt / Math.max(.42, len / .78);
      const k = MathUtils.smootherstep(Math.min(u, 1), 0, 1), a = from.a + da * k, r = from.r + dr * k;
      tip.set(Math.cos(a) * r, from.y + dy * k, Math.sin(a) * r);
    }
    if (u < 1) return;
    if (s.grip === SHUT) { held = job.p; if (held.slot !== null) { slots[held.slot].part = null; held.slot = null; } yaw.attach(held.m); held.off = held.m.position.clone().sub(gripLocal()); }
    if (s.grip === OPEN && held) {
      scene.attach(held.m); held.m.position.set(job.to.x, job.to.y, job.to.z);
      held.slot = job.to.slot; if (held.slot !== null) slots[held.slot].part = held; held = null;
    }
    step++; u = 0; from = cyl(tip);
    if (step >= plan.length) { plan = []; job = null; }
  }
  const tmp = new Vector3();
  function gripLocal() { return tmp.set(Math.hypot(tip.x, tip.z), tip.y - BASE, 0); }

  /* ---------- pointer ---------- */
  const ray = new Raycaster(), ndc = new Vector2(), ground = new Plane(new Vector3(0, 1, 0), 0), goal = new Vector3();
  let leadUntil = 0;
  const cross = new Mesh(new RingGeometry(.05, .056, 48), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: DoubleSide }));
  cross.rotation.x = -Math.PI / 2; cross.position.y = .004; scene.add(cross);
  function floorAt(e, lim) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
    const p = new Vector3();
    if (!ray.ray.intersectPlane(ground, p)) return null;
    const d = Math.hypot(p.x, p.z);
    if (d > lim) return null;
    const c = MathUtils.clamp(d, .4, .88) / (d || 1); p.x *= c; p.z *= c; return p;
  }
  canvas.addEventListener("pointermove", (e) => {
    if (S.drag.on || e.pointerType === "touch") return;
    const p = floorAt(e, 1.15);
    if (p) { goal.copy(p); leadUntil = performance.now() + 900; }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (S.drag.moved > 6) return;
    const p = floorAt(e, 1.3); if (p) dropAt(p);
  });
  const btn = document.querySelector("[data-cell=drop]");
  if (btn) { btn.hidden = false; btn.addEventListener("click", () => dropAt(freeSpot())); }
  function dropAt(p) {
    leadUntil = 0;
    if (!clearOf(p.x, p.z)) { say("Something is already there. Pick a clear spot."); return; }
    let part;
    if (parts.length < MAX) part = spawn(p.x, p.z, true);
    else {
      part = parts.find((k) => k.slot === null && k !== held && (!job || job.p !== k)) || parts.find((k) => k !== held && (!job || job.p !== k));
      if (part.slot !== null) { slots[part.slot].part = null; part.slot = null; }
      part.m.position.set(p.x, .6, p.z); part.m.rotation.y = Math.atan2(-p.z, p.x); part.vy = 0; part.falling = true;
    }
    clearing = false;
    if (S.moving()) say("Part dropped. The arm will come for it.");
    else { part.falling = false; part.m.position.y = CUBE / 2; say("Part placed. Press Play motion in the footer to start the arm."); }
    S.kick();
  }

  /* ---------- readout ---------- */
  const out = { t: document.querySelector("[data-cell=task]"), a: document.querySelector("[data-cell=angles]") };
  let sayUntil = 0, tick = 0;
  function say(t) { if (out.t) out.t.textContent = t; sayUntil = performance.now() + 1800; }
  const deg = (r) => Math.round(MathUtils.radToDeg(wrap(r))).toString().replace("-", "\u2212") + "\u00b0";

  /* ---------- framing ---------- */
  S.onResize = ({ w, h }) => {
    const wide = w / h > 1.15;
    view.shiftX = wide ? (w < 1200 ? .25 : .2) : 0; view.shiftY = wide ? (h < 800 ? -.045 : -.01) : .05;
    view.fit = wide ? Math.max(w < 1200 ? 1.2 : 1, 1.62 / (w / h)) : Math.max(1, 1.12 / (w / h));
  };

  const base0 = view.az;
  S.onFrame = (dt, t) => {
    const now = performance.now(), lead = now < leadUntil && !S.drag.on;
    view.az = base0 + Math.sin(t * .13) * .22;
    if (dt) {
      for (const p of parts) if (p.falling) {
        p.vy -= 5.5 * dt; p.m.position.y += p.vy * dt;
        if (p.m.position.y <= CUBE / 2) { p.m.position.y = CUBE / 2; p.vy *= -.32; if (Math.abs(p.vy) < .16) p.falling = false; }
      }
      if (lead) {
        const c = cyl(tip), g = cyl(goal), k = 1 - Math.exp(-dt * 7);
        const a = c.a + wrap(g.a - c.a) * k, r = c.r + (g.r - c.r) * k;
        tip.set(Math.cos(a) * r, c.y + ((held ? .22 : .17) - c.y) * k, Math.sin(a) * r);
        from = cyl(tip); u = 0;
        if (step && plan.length && !held) { plan = []; job = null; gripGoal = OPEN; }     // re-plan after being led away
        else if (held && step > 4) step = 4;
        else if (held && step === 3) step = 4;
      } else auto(dt);
      grip += (gripGoal - grip) * (1 - Math.exp(-dt * 16));
    }
    pose(dt, grip);
    if (held) held.m.position.copy(gripLocal()).add(held.off);
    cross.position.x = goal.x; cross.position.z = goal.z; cross.material.opacity += ((lead ? .8 : 0) - cross.material.opacity) * .18;
    if (++tick % 4 === 0 && now > sayUntil && out.t) {
      const tx = lead ? "Following your pointer" : label; if (out.t.textContent !== tx) out.t.textContent = tx;
      if (out.a) out.a.textContent = `Base ${deg(q.yaw)}, shoulder ${deg(q.sh)}, elbow ${deg(q.el)}`;
    }
  };
  pose(0, OPEN);
  host.classList.add("is-live");
  S.start();
}
