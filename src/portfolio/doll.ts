import { Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { reducedMotion } from "./appearance";
import { contact } from "./content";

type Outfit = (typeof contact.outfits)[number];
type Drag = { id: number; startX: number; startY: number; x: number; y: number; turn: number };
const { clamp, degToRad } = MathUtils;

function release(model: Group) {
  model.removeFromParent();
  model.traverse(node => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      material.map?.image?.close?.();
      material.map?.dispose();
      material.dispose();
    }
  });
}

export function createDoll(
  stage: HTMLElement, actor: HTMLElement, canvas: HTMLCanvasElement, figure: HTMLButtonElement,
  initial: Outfit, chatting: boolean, signal: AbortSignal,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.1, 50);
  const group = new Group();
  scene.add(group);
  const loader = new GLTFLoader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const models = new Map<Outfit, Group>();
  const mobile = matchMedia("(max-width: 900px)");
  let current = initial;
  let turn: { next: Outfit; start: number } | undefined;
  let drag: Drag | undefined;
  let moved = false;
  let width = 0, height = 0, ppu = 1;
  let x = 0, y = 0, vx = 0, vy = 0;
  let cursor = 0, yaw = 0, bounce = 0;
  let visible = false, disposed = false;
  let frame = 0, previous = performance.now();

  function show(outfit: Outfit) {
    current = outfit;
    group.clear();
    const model = models.get(outfit);
    if (model) group.add(model);
    else actor.classList.remove("rendering");
    schedule();
  }

  async function load(outfit: Outfit) {
    try {
      const response = await fetch(outfit.model, { signal });
      if (!response.ok || disposed) return;
      const { scene: model } = await loader.parseAsync(await response.arrayBuffer(), "/doll/");
      // A parse already in progress may finish after the visitor has navigated away.
      if (disposed) return release(model);
      let textured = false;
      model.traverse(node => {
        if (!(node instanceof Mesh) || !(node.material instanceof MeshBasicMaterial)) return;
        const material = node.material;
        if (!material.map?.image) return;
        textured = true;
        material.alphaTest = 0.02;
        material.depthWrite = true;
        material.map.anisotropy = anisotropy;
      });
      if (!textured) return release(model);
      models.set(outfit, model);
      if (current === outfit) show(current);
    } catch {
      // The matching WebP stays visible if fetching or decoding this outfit fails.
    }
  }

  function resize() {
    if (disposed) return;
    width = stage.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(canvas.clientWidth, height, false);
    camera.aspect = canvas.clientWidth / height;
    // Frame every model to the same CSS hit area as its fallback, with the origin at the feet.
    const dollHeight = figure.clientHeight;
    ppu = dollHeight / 1.965;
    const half = height / (2 * ppu);
    const feet = figure.offsetTop + dollHeight;
    camera.position.set(0, feet / ppu - half, half / Math.tan(degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    schedule();
  }

  function schedule() {
    if (!frame && !disposed && visible && !document.hidden && width && height) {
      frame = requestAnimationFrame(draw);
    }
  }

  function syncVisibility() {
    if (visible && !document.hidden) {
      previous = performance.now();
      schedule();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function draw(now: number) {
    frame = 0;
    const dt = clamp((now - previous) / 1000, 0, 0.033);
    previous = now;
    const still = reducedMotion.matches;
    const limit = Math.max(0, width / 2 / ppu - 0.43);
    const home = chatting && !mobile.matches ? -Math.min(limit, 1.17) : 0;
    const half = height / (2 * ppu);
    const ceiling = camera.position.y + half - 2.01;

    if (still || !models.has(current)) {
      x = home;
      y = vx = vy = yaw = bounce = 0;
      if (turn) show(turn.next);
      turn = undefined;
    } else if (!drag) {
      vx += ((home - x) * 46 - vx * 9) * dt;
      vy += (-y * 46 - vy * 9) * dt;
      x += vx * dt;
      y += vy * dt;
      if (Math.abs(home - x) + Math.abs(vx) < 0.0001) { x = home; vx = 0; }
      if (Math.abs(y) + Math.abs(vy) < 0.0001) { y = vy = 0; }
    }
    x = clamp(x, -limit, limit);
    y = clamp(y, camera.position.y - half + 0.04, ceiling);

    // Translate the whole view so she faces forward even at the edge of the stage.
    actor.style.transform = "translate(" + x * ppu + "px," + -y * ppu + "px)";
    actor.style.setProperty("--shadow-y", y * ppu + "px");
    actor.style.setProperty("--shadow-scale", String(1 - Math.max(0, y) * 0.8));
    if (!models.has(current)) return;

    const idle = clamp(cursor * 15 + Math.sin(now / 2600) * 4, -15, 15);
    const aim = drag?.turn ?? idle;
    if (!still) yaw += (aim - yaw) * Math.min(1, dt * 7);
    let angle = yaw;
    if (turn) {
      let t = (now - turn.start) / 520;
      if (t >= 0.5 && current !== turn.next) {
        show(turn.next);
        // Show the edge even if a slow frame skipped over the midpoint.
        if (t < 1) t = 0.5;
      }
      if (t < 0.5) angle = yaw + (82 - yaw) * Math.pow(t * 2, 1.6);
      else if (t < 1) angle = -82 + (yaw + 82) * (1 - Math.pow(2 - t * 2, 1.8));
      else turn = undefined;
    }

    bounce = Math.max(0, bounce - dt * 1.9);
    const lift = Math.abs(Math.sin((1 - bounce) * Math.PI * 3)) * bounce * 0.045;
    group.rotation.y = degToRad(angle);
    group.rotation.z = clamp(-vx * 0.03, -0.12, 0.12) + clamp((drag?.turn ?? 0) * -0.0016, -0.1, 0.1);
    group.position.y = Math.min(lift, ceiling - y);
    group.scale.y = still ? 1 : 1 + Math.sin(now / 1500) * 0.0022;
    try {
      renderer.render(scene, camera);
    } catch {
      dispose();
      return;
    }
    actor.classList.add("rendering");
    if (!still) schedule();
  }

  stage.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    const dx = event.clientX - stage.getBoundingClientRect().left - width / 2 - x * ppu;
    cursor = clamp(dx / (width / 2), -1, 1);
  }, { signal });
  stage.addEventListener("pointerleave", () => { cursor = 0; }, { signal });

  figure.addEventListener("pointerdown", event => {
    moved = false;
    if (disposed || reducedMotion.matches || !models.has(current) || drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y, turn: 0 };
    vx = vy = 0;
    figure.setPointerCapture(event.pointerId);
  }, { signal });
  figure.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 5) moved = true;
    if (!moved) return;
    x = drag.x + dx / ppu;
    y = drag.y - dy / ppu;
    drag.turn = current.fullSpin ? dx * 360 / Math.min(280, width * 0.4) : clamp(dx * 0.22, -36, 36);
  }, { signal });
  figure.addEventListener("lostpointercapture", event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    if (current.fullSpin) yaw = MathUtils.euclideanModulo(yaw + 180, 360) - 180;
  }, { signal });
  figure.addEventListener("click", event => {
    if (moved && event.detail) event.stopImmediatePropagation();
  }, { capture: true, signal });

  const sizing = new ResizeObserver(resize);
  sizing.observe(actor);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncVisibility();
  });
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", syncVisibility, { signal });
  reducedMotion.addEventListener("change", () => { drag = undefined; schedule(); }, { signal });
  mobile.addEventListener("change", resize, { signal });

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    sizing.disconnect();
    visibility.disconnect();
    for (const model of models.values()) release(model);
    models.clear();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
    actor.classList.remove("rendering");
    actor.style.removeProperty("transform");
    actor.style.removeProperty("--shadow-y");
    actor.style.removeProperty("--shadow-scale");
  }
  signal.addEventListener("abort", dispose, { once: true });
  canvas.addEventListener("webglcontextlost", dispose, { signal });
  resize();
  load(contact.outfits[0]).then(() => {
    if (!disposed) contact.outfits.slice(1).forEach(load);
  });

  return {
    setChat(open: boolean) {
      chatting = open;
      schedule();
    },
    wear(outfit: Outfit) {
      if (outfit === (turn?.next ?? current)) return;
      drag = undefined;
      turn = undefined;
      if (outfit === current) return;
      if (reducedMotion.matches || !models.has(current) || !models.has(outfit)) {
        show(outfit);
      } else {
        yaw = clamp(yaw, -36, 36);
        turn = { next: outfit, start: performance.now() };
        schedule();
      }
    },
    poke() {
      if (!reducedMotion.matches) bounce = 1;
    },
  };
}
