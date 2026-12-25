/* =========================================================
   Bat wing mechanism, concept model.
   Three motions named in the project: flapping, morphing, twisting.
   Steering without a rudder: one wing is made smaller than the other,
   so it pushes less air. The vehicle banks and turns towards it.
   Proportions are illustrative; this is not the original CAD.
   Source file. The site loads the bundled copy in js/3d/.
   ========================================================= */
import {
  Group, Mesh, PlaneGeometry, ShaderMaterial, BufferGeometry, BufferAttribute, CylinderGeometry, SphereGeometry, CapsuleGeometry, ConeGeometry, Line, LineBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, Vector3, DoubleSide, MathUtils
} from "three";
import { makeScene, cssColor, reduced } from "./common.js";

document.querySelectorAll("[data-wing]").forEach((host) => { try { init(host); } catch (e) { host.classList.add("no-gl"); } });

function init(host) {
  const full = host.dataset.wing === "full";
  const S = makeScene(host, "3D concept model of a bat-inspired vehicle that flaps, folds and twists its wings, and steers by making one wing smaller than the other. Drag to look around.",
    { fov: 30, dist: 4.75, az: .32, el: .46, target: [0, .06, .1], shadows: false, elMin: -.1, elMax: 1.4 });
  const { scene, view } = S;
  const CYAN = cssColor("--c-cyan", "56 205 240"), VIOLET = cssColor("--c-violet", "150 112 255"), BLUE = cssColor("--c-blue", "92 132 255");
  const P = { amp: 34, freq: .55, fold: .5, twist: 14, steer: full ? .5 : 0 };      // steer: -1 left … +1 right
  const craft = new Group(); scene.add(craft);                                       // everything that banks

  const bone = new MeshPhysicalMaterial({ color: 0xdde5f6, roughness: .35, clearcoat: .5 });
  const pin = new MeshBasicMaterial({ color: CYAN });
  const skin = new MeshPhysicalMaterial({ color: VIOLET.clone().lerp(BLUE, .35), roughness: .5, transparent: true, opacity: .62, side: DoubleSide, emissive: VIOLET, emissiveIntensity: .14, sheen: 1, depthWrite: false });
  const dark = new MeshStandardMaterial({ color: 0x1d2742, metalness: .6, roughness: .4 });

  /* body */
  const body = new Group(); craft.add(body);
  const hull = new Mesh(new CapsuleGeometry(.1, .42, 10, 32), dark); hull.rotation.x = Math.PI / 2; body.add(hull);
  const nose = new Mesh(new SphereGeometry(.088, 32, 20), bone); nose.position.set(0, .02, -.3); nose.scale.set(1, .92, 1.25); body.add(nose);
  for (const s of [1, -1]) { const e = new Mesh(new ConeGeometry(.032, .1, 20), bone); e.position.set(s * .05, .11, -.3); e.rotation.z = -s * .25; body.add(e); }
  const band = new Mesh(new CylinderGeometry(.106, .106, .05, 40, 1, true), pin); band.rotation.x = Math.PI / 2; band.scale.setScalar(1); band.material = bone; body.add(band);

  /* one wing = 7 bones + a skin of 4 patches, rebuilt every frame */
  const NU = 8, NV = 8, PATCH = 4, COUNT = PATCH * (NU + 1) * (NV + 1);
  function wing(side) {
    const g = new Group(); craft.add(g);
    const bones = Array.from({ length: 5 }, (_, i) => { const m = new Mesh(new CylinderGeometry(i < 2 ? .015 : .006, i < 2 ? .019 : .012, 1, 12), bone); g.add(m); return m; });
    const pins = Array.from({ length: 3 }, (_, i) => { const m = new Mesh(new SphereGeometry(i ? .026 : .034, 20, 14), pin); g.add(m); return m; });
    const geo = new BufferGeometry(), pos = new Float32Array(COUNT * 3), idx = [];
    for (let p = 0; p < PATCH; p++) for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const a = p * (NU + 1) * (NV + 1) + i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    geo.setAttribute("position", new BufferAttribute(pos, 3)); geo.setIndex(idx);
    const m = new Mesh(geo, skin); m.frustumCulled = false; g.add(m);
    return { side, bones, pins, geo, pos };
  }
  const wings = [wing(1), wing(-1)];

  const trail = [], TN = 90, tg = new BufferGeometry(), tp = new Float32Array(TN * 3);
  tg.setAttribute("position", new BufferAttribute(tp, 3));
  const path = new Line(tg, new LineBasicMaterial({ color: CYAN, transparent: true, opacity: .75 })); path.frustumCulled = false; craft.add(path);

  const up = new Vector3(0, 1, 0), v = new Vector3(), a3 = new Vector3(), b3 = new Vector3(), c3 = new Vector3();
  const rad = MathUtils.degToRad;
  function place(m, a, b) { v.subVectors(b, a); const l = v.length(); m.position.copy(a).addScaledVector(v, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(up, v.normalize()); }

  /* how far a wing is folded: the normal fold in the beat, plus extra on the inside of a turn */
  function foldOf(phase, side, steer) {
    const beat = P.fold * (.18 + .82 * (.5 + .5 * Math.cos(phase))), inner = Math.max(0, steer * side), outer = Math.max(0, -steer * side);
    return beat * (1 - .6 * outer) + (1 - beat) * .85 * inner;            // folds most while the wing is moving up
  }

  function shape(phase, f) {
    const flap = Math.sin(phase) * rad(P.amp) + rad(6);
    const tw = Math.cos(phase) * rad(P.twist);
    /* flat wing: x = span, z = towards the tail */
    const sh = new Vector3(.09, .03, -.13);
    const a1 = rad(16 + 34 * f), a2 = rad(-20 - 52 * f);
    const el = new Vector3(sh.x + .42 * Math.cos(a1), 0, sh.z + .42 * Math.sin(a1));
    const wr = new Vector3(el.x + .46 * Math.cos(a2), 0, el.z + .46 * Math.sin(a2));
    const open = 1 - .62 * f, dir = [2, 40, 74].map((d) => rad(4 + 24 * f + d * open)), len = [.8, .74, .62];
    const tips = dir.map((d, i) => new Vector3(wr.x + len[i] * Math.cos(d), 0, wr.z + len[i] * Math.sin(d)));
    const hip = new Vector3(.08, .0, .26);
    const bend = (p) => {                                                  // twist about the span, then flap about the shoulder
      const s = MathUtils.clamp((p.x - sh.x) / 1.6, 0, 1.2), th = tw * s, dz = p.z + .06;
      const y = p.y - Math.sin(th) * dz, z = -.06 + Math.cos(th) * dz, fl = flap * (.72 + .5 * s), x = p.x - sh.x;
      return p.set(sh.x + x * Math.cos(fl) - y * Math.sin(fl), sh.y + x * Math.sin(fl) + y * Math.cos(fl), z);
    };
    const flat = { sh: sh.clone().setY(0), el: el.clone(), wr: wr.clone(), tips: tips.map((t) => t.clone()), hip: hip.clone() };
    return { flat, bend };
  }

  function surface(phase, f) {
    const s = shape(phase, f), { flat, bend } = s, G = flat;
    const quad = [[G.sh, G.el, G.hip, null], [G.el, G.wr, null, G.tips[2]], [G.wr, G.tips[2], null, G.tips[1]], [G.wr, G.tips[1], null, G.tips[0]]];
    const mid = G.hip.clone().lerp(G.tips[2], .5); mid.z -= .06;            // trailing edge between body and last digit
    const pts = new Float32Array(COUNT * 3); let k = 0;
    for (let p = 0; p < PATCH; p++) for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const uu = i / NU, w = j / NV; let camber;
      if (p < 2) {                                                          // arm wing: leading edge to trailing edge
        a3.lerpVectors(p ? G.el : G.sh, p ? G.wr : G.el, w);
        b3.lerpVectors(p ? mid : G.hip, p ? G.tips[2] : mid, w); b3.z -= Math.sin(w * Math.PI) * .07;
        c3.lerpVectors(a3, b3, uu); camber = Math.sin(uu * Math.PI) * .045;
      } else {                                                              // hand wing: fan from the wrist
        const t0 = quad[p][1], t1 = quad[p][3];
        a3.lerpVectors(t0, t1, w).sub(G.wr).multiplyScalar(uu * (1 - .2 * Math.sin(w * Math.PI) * uu));
        c3.copy(G.wr).add(a3); camber = Math.sin(w * Math.PI) * uu * .035;
      }
      c3.y = camber; bend(c3);
      pts[k++] = c3.x; pts[k++] = c3.y; pts[k++] = c3.z;
    }
    const J = [G.sh, G.el, G.wr, ...G.tips].map((p) => bend(p.clone()));
    return { pts, J };
  }
  function areaOf(pts) {
    const ix = wings[0].geo.index.array; let area = 0;
    for (let i = 0; i < ix.length; i += 3) {
      a3.fromArray(pts, ix[i] * 3); b3.fromArray(pts, ix[i + 1] * 3).sub(a3); c3.fromArray(pts, ix[i + 2] * 3).sub(a3); area += b3.cross(c3).length() / 2;
    }
    return area;
  }
  function rebuild(phase, steer) {
    let tip;
    for (const w of wings) {
      const { pts, J } = surface(phase, foldOf(phase, w.side, steer));
      for (let i = 0; i < pts.length; i += 3) { w.pos[i] = pts[i] * w.side; w.pos[i + 1] = pts[i + 1]; w.pos[i + 2] = pts[i + 2]; }
      w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals();
      const M = J.map((p) => new Vector3(p.x * w.side, p.y, p.z));
      place(w.bones[0], M[0], M[1]); place(w.bones[1], M[1], M[2]);
      for (let i = 0; i < 3; i++) { place(w.bones[2 + i], M[2], M[3 + i]); w.pins[i].position.copy(M[i]); }
      if (w.side === 1) tip = M[3];
    }
    return tip;
  }
  /* wing area halfway through the downstroke, as a share of the open wing */
  const DOWN = Math.PI, open = areaOf(surface(DOWN, 0).pts);
  const share = (side, steer) => Math.min(1, areaOf(surface(DOWN, foldOf(DOWN, side, steer)).pts) / open);

  /* ground that slides and turns underneath, with the track flown so far */
  const G0 = -.95;
  const ground = new Mesh(new PlaneGeometry(9, 9), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uPos: { value: [0, 0] }, uHead: { value: 0 }, uCol: { value: BLUE } },
    vertexShader: "varying vec2 p; void main(){ p = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 p; uniform vec2 uPos; uniform float uHead; uniform vec3 uCol;
      float grid(vec2 q){ vec2 g = abs(fract(q - .5) - .5) / fwidth(q); return 1. - min(min(g.x, g.y), 1.); }
      void main(){ float c = cos(uHead), s = sin(uHead); vec2 w = uPos + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        float a = (grid(w * 2.) * .28 + grid(w * .5) * .55) * smoothstep(4.2, .6, length(p)); gl_FragColor = vec4(uCol, a); }`
  }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = G0; scene.add(ground);
  const TR = 260, track = [], kg = new BufferGeometry(), kp = new Float32Array(TR * 3); kg.setAttribute("position", new BufferAttribute(kp, 3));
  const flown = new Line(kg, new LineBasicMaterial({ color: VIOLET, transparent: true, opacity: .95 })); flown.frustumCulled = false; scene.add(flown);

  /* arrows: air pushed by each wing */
  const jet = [1, -1].map((side) => {
    const g = new Group(), m = new MeshBasicMaterial({ color: CYAN, transparent: true, opacity: .8, depthWrite: false });
    const shaft = new Mesh(new CylinderGeometry(.02, .02, 1, 12), m), tipc = new Mesh(new ConeGeometry(.064, .13, 20), m);
    tipc.rotation.x = Math.PI; g.add(shaft, tipc); g.position.set(side * .78, -.12, .1); g.rotation.x = -.45; craft.add(g);
    return { side, shaft, tipc, m };
  });

  /* controls (case-study page only) */
  const box = host.parentElement.querySelector(".demo-controls"), ro = host.parentElement.querySelector(".demo-readout");
  if (full && box) {
    [["Steer", "steer", -1, 1, .05, (x) => (+x ? (x < 0 ? "Left " : "Right ") + Math.round(Math.abs(x) * 100) + "%" : "Straight")], ["Flap angle", "amp", 0, 55, 1, (x) => "\u00b1" + x + "\u00b0"], ["Morphing (fold)", "fold", 0, 1, .01, (x) => Math.round(x * 100) + "%"], ["Twist", "twist", 0, 35, 1, (x) => "\u00b1" + x + "\u00b0"], ["Wingbeats", "freq", .1, 1.6, .05, (x) => (+x).toFixed(2) + " Hz"]].forEach(([n, key, lo, hi, st, fm]) => {
      const l = document.createElement("label"), o = document.createElement("output"), i = document.createElement("input"), t = document.createElement("span");
      l.className = "ctl"; t.textContent = n; i.type = "range"; i.min = lo; i.max = hi; i.step = st; i.value = P[key]; o.textContent = fm(P[key]);
      i.addEventListener("input", () => { P[key] = +i.value; o.textContent = fm(i.value); S.kick(); });
      l.append(t, o, i); box.append(l);
    });
  }
  let ph = .8, tick = 0, steer = full ? P.steer : .5, head = 0, px = 0, pz = 0, bank = 0;
  S.onResize = ({ w, h }) => { view.fit = Math.max(.92, 1.5 / (w / h)); };
  S.onFrame = (dt, t) => {
    ph += dt * P.freq * Math.PI * 2;
    if (!full && dt) P.steer = Math.sin(t * .42) * .85;                      // the card flies gentle S-turns by itself
    const goal = !full && !dt ? .5 : P.steer; steer = dt ? steer + (goal - steer) * (1 - Math.exp(-dt * 3)) : goal;

    const right = share(1, steer), left = share(-1, steer), beat = Math.min(1.6, P.amp / 34 * P.freq / .55), diff = left - right;
    const tip = rebuild(ph, steer);
    bank = MathUtils.clamp(diff * 1.5 * Math.min(1, beat), -.7, .7); head += dt * diff * beat * 1.7;
    const v0 = .35 + .45 * beat; px += Math.sin(head) * v0 * dt; pz -= Math.cos(head) * v0 * dt;
    craft.rotation.z = -bank; craft.position.y = -Math.sin(ph) * .0006 * P.amp;

    ground.material.uniforms.uPos.value = [px, pz]; ground.material.uniforms.uHead.value = head;
    if (dt) { track.push(px, pz); while (track.length > TR * 2) track.splice(0, 2); }
    const c = Math.cos(head), s = Math.sin(head), n = track.length / 2;
    for (let i = 0; i < n; i++) { const dx = track[i * 2] - px, dz = track[i * 2 + 1] - pz; kp[i * 3] = dx * c + dz * s; kp[i * 3 + 1] = G0 + .004; kp[i * 3 + 2] = -dx * s + dz * c; }
    kg.setDrawRange(0, n); kg.attributes.position.needsUpdate = true;

    const down = Math.max(0, -Math.cos(ph));
    for (const a of jet) {
      const l = (a.side > 0 ? right : left) ** 2 * Math.min(1.3, beat) * (.22 + .5 * down);
      a.shaft.scale.y = Math.max(.001, l); a.shaft.position.y = -l / 2; a.tipc.position.y = -l - .05; a.tipc.scale.setScalar(.6 + .5 * Math.min(1, l * 1.6)); a.m.opacity = beat < .02 ? 0 : .45 + .55 * down;
    }
    if (dt) { trail.push(tip.x, tip.y, tip.z); while (trail.length > TN * 3) trail.splice(0, 3); }
    tp.set(trail); tg.setDrawRange(0, trail.length / 3); tg.attributes.position.needsUpdate = true;
    if (!S.drag.on && !full) view.az = .3 + Math.sin(t * .2) * .3;
    if (ro && (!dt || ++tick % 6 === 0)) {
      const pc = (x) => Math.round(x * 100) + "%", side = diff > 0 ? ["left", "right"] : ["right", "left"];
      ro.textContent = `Wing size on the downstroke: left ${pc(left)}, right ${pc(right)}. ` + (beat < .02 ? "With no flapping there is no push, so nothing steers it." : Math.abs(diff) < .015 ? "Both wings push the same amount of air, so it flies straight." : `The ${side[0]} wing pushes more air, so it banks and turns ${side[1]}. No rudder needed.`);
    }
  };
  window.HTwing = { P, share, state: () => ({ head, bank, steer }) };
  host.classList.add("is-live"); S.start(); if (reduced) S.kick();
}
