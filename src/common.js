/* Shared helpers for the two 3D scenes. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, DirectionalLight, HemisphereLight,
  Mesh, BoxGeometry, MeshBasicMaterial, BackSide, Color, MathUtils, SRGBColorSpace,
  ACESFilmicToneMapping, PCFShadowMap, Vector3
} from "three";

export const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function cssColor(name, fallback) {
  const v = (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback).split(/\s+/).map(Number);
  return new Color().setRGB(v[0] / 255, v[1] / 255, v[2] / 255, SRGBColorSpace);
}

/* A dark studio with three softboxes, used only for reflections. */
function studio(renderer) {
  const s = new Scene();
  const box = (w, h, d, x, y, z, c, k) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: 0x0b1228, side: BackSide })));
  box(7, 3, .1, 0, 8, 1, 0xffffff, 7);
  box(2, 7, .1, -8, 2, 3, 0x7fd8ff, 5);
  box(2, 7, .1, 8, 2, -3, 0x9a86ff, 5);
  box(5, 1.2, .1, 2, 1.5, 8, 0xdfe8ff, 2.2);
  const g = new PMREMGenerator(renderer);
  const env = g.fromScene(s, .04).texture;
  g.dispose();
  return env;
}

export function makeScene(host, label, { fov = 32, dist = 3, az = .7, el = .4, target = [0, .3, 0], shadows = true, elMin = .1, elMax = 1.2 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "gl";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;
  host.insertBefore(canvas, host.firstChild);

  const scene = new Scene();
  scene.environment = studio(renderer);
  scene.environmentIntensity = .75;
  scene.add(new HemisphereLight(0xa9c1ff, 0x0a0f22, .5));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(1.6, 3.4, 1.5);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -.0006;
    key.shadow.normalBias = .01;
    Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: .5, far: 8 });
  }
  scene.add(key);

  const camera = new PerspectiveCamera(fov, 1, .05, 40);
  const view = { az, el, dist, target: new Vector3(...target), offAz: 0, offEl: 0, shiftX: 0, shiftY: 0, fit: 1 };
  const size = { w: 1, h: 1 };
  function resize() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    size.w = r.width; size.h = r.height;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    api.onResize && api.onResize(size);
    camera.setViewOffset(size.w, size.h, -view.shiftX * size.w, -view.shiftY * size.h, size.w, size.h);
    camera.updateProjectionMatrix();
    kick();
  }

  /* drag to look around */
  const drag = { on: false, moved: 0, x: 0, y: 0 };
  canvas.addEventListener("pointerdown", (e) => {
    drag.on = true; drag.moved = 0; drag.x = e.clientX; drag.y = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag.on) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.moved < 5) return;
    canvas.classList.add("is-dragging");
    view.offAz -= dx * .008;
    view.offEl = MathUtils.clamp(view.offEl + dy * .005, elMin - view.el, elMax - view.el);
    kick();
  });
  const end = () => { drag.on = false; canvas.classList.remove("is-dragging"); };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  /* draw loop: only while visible, only while motion is allowed */
  let visible = false, raf = 0, last = 0, clock = 0;
  const moving = () => !(window.HT && window.HT.paused);
  function draw(dt) {
    clock += dt;
    api.onFrame && api.onFrame(dt, clock);
    const a = view.az + view.offAz, e = view.el + view.offEl, d = view.dist * view.fit;
    camera.position.set(view.target.x + d * Math.cos(e) * Math.sin(a), view.target.y + d * Math.sin(e), view.target.z + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(view.target);
    renderer.render(scene, camera);
  }
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((now - last) / 1000, .05); last = now;
    draw(moving() ? dt : 0);
    if (moving()) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const api = { canvas, renderer, scene, camera, view, size, drag, kick, draw, key, moving, onFrame: null, onResize: null, resize,
    start() {
      resize();
      new ResizeObserver(resize).observe(host);
      new IntersectionObserver((e) => { visible = e[0].isIntersecting; kick(); }).observe(host);
      document.addEventListener("visibilitychange", kick);
      document.addEventListener("ht:motion", kick);
      if (window.__shot) window.__shot.push(api);
    } };
  return api;
}
