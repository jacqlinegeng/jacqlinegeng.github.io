// In source pixels, measured at the centre of the face. The feet are registered
// across the spin, but the head moves slightly. Sample its horizontal centre
// every third frame (smoothed hair silhouette at rows 70–127).
const heads = {
  "off-duty": {
    y: 120,
    x: [
      280, 278, 274, 269, 264, 262, 264, 266, 268, 270, 272, 275, 279, 284, 290, 294, 295, 293, 291, 288, 285,
      283, 282, 282,
    ],
  },
  boardroom: {
    y: 123,
    x: [
      279, 280, 282, 285, 285, 285, 288, 293, 292, 291, 287, 283, 278, 276, 276, 276, 273, 273, 274, 275, 277,
      278, 279, 279,
    ],
  },
  gala: {
    y: 119,
    x: [
      277, 277, 277, 274, 271, 270, 271, 274, 275, 278, 281, 281, 280, 278, 278, 281, 284, 285, 288, 289, 288,
      285, 281, 279,
    ],
  },
};

const mix = (from, to, t) => from + (to - from) * t;

// The doll is a ring of 72 pictures per outfit. Dragging only changes which picture shows.
// frameUrl(outfit, k) returns the address of picture k. Picture 0 is the front, and she turns to the viewer's left first.
export function startDoll({
  canvas: cv,
  stage: st,
  hint,
  frameUrl,
  first = "off-duty",
  others = ["boardroom", "gala"],
  onPoke,
  onToggleZoom,
}) {
  const FRAMES = 72,
    FW = 560,
    FH = 900,
    BODY = 840,
    FEET = 880,
    g = cv.getContext("2d"),
    stop = new AbortController(),
    on = (e, t, f) => e.addEventListener(t, f, { signal: stop.signal });
  const motion = matchMedia("(prefers-reduced-motion: reduce)"),
    step = innerWidth <= 900 ? 2 : 1,
    sets = {};
  let still = motion.matches;
  let zoom = 0,
    zoomTarget = 0,
    foot = 0,
    edgeFade;
  let cur = first,
    W = 0,
    H = 0,
    scale = 1,
    ang = 0,
    vel = 0,
    drag = null,
    tw = null,
    aim = null,
    wig = 0,
    raf = 0,
    last = "",
    said = "",
    dead = false,
    want = 0;
  function size() {
    const small = innerWidth <= 900;
    const bounds = cv.getBoundingClientRect();
    W = bounds.width;
    H = bounds.height;
    if (!W || !H) return;
    cv.width = Math.round(W * devicePixelRatio);
    cv.height = Math.round(H * devicePixelRatio);
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    g.imageSmoothingQuality = "high";
    // Leave room for the soles and a little clear space above the hair.
    foot = H - 5;
    const height = Math.min(small ? 330 : 500, foot - 5);
    scale = height / BODY;
    st.style.setProperty("--foot", foot + "px");
    st.style.setProperty("--doll-height", height + "px");
    edgeFade = g.createLinearGradient(0, H * 0.82, 0, H);
    edgeFade.addColorStop(0, "transparent");
    edgeFade.addColorStop(1, "black");
    last = "";
  }
  const ro = new ResizeObserver(size);
  ro.observe(cv);
  on(window, "resize", size);
  size();
  const pic = (u) =>
    new Promise((ok, no) => {
      const i = new Image();
      i.onload = () =>
        i.decode().then(
          () => ok(i),
          () => ok(i),
        );
      i.onerror = () => no(new Error("missing " + u));
      i.src = u;
    });
  // the front picture shows first, the rest follow
  const load = (n) =>
    (sets[n] ??= (() => {
      const s = { im: [] };
      s.front = pic(frameUrl(n, 0)).then((i) => {
        s.im[0] = i;
      });
      s.all = s.front
        .then(() =>
          Promise.all(
            Array.from({ length: FRAMES / step - 1 }, (_, k) =>
              pic(frameUrl(n, (k + 1) * step)).then((i) => {
                s.im[k + 1] = i;
              }),
            ),
          ),
        )
        .then(() => {
          s.ready = true;
        });
      return s;
    })());
  const norm = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  const count = FRAMES / step;
  const frameIndex = (a) => ((Math.round((-a / 360) * count) % count) + count) % count;
  function draw(a) {
    const s = sets[cur];
    let k = frameIndex(a);
    if (!s) return;
    if (!s.im[k]) k = 0;
    const key = cur + k + "/" + zoom;
    if (key === last || !s.im[k]) return;
    last = key;
    g.clearRect(0, 0, W, H);
    const t = zoom * zoom * (3 - 2 * zoom);
    const head = heads[cur];
    const sample = (k * step) / 3;
    const i = Math.floor(sample);
    const headX = mix(head.x[i], head.x[(i + 1) % head.x.length], sample - i);
    const closeUp = scale * 2.3;
    const drawScale = mix(scale, closeUp, t);
    const left = W / 2 - mix((FW / 2) * scale, headX * closeUp, t);
    const top = mix(foot - FEET * scale, H * 0.42 - head.y * closeUp, t);
    g.drawImage(s.im[k], left, top, FW * drawScale, FH * drawScale);
    // Soften only the cropped lower edge, above the two text controls.
    if (t > 0) {
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.globalAlpha = t;
      g.fillStyle = edgeFade;
      g.fillRect(0, 0, W, H);
      g.restore();
    }
  }

  function setZoom(enabled, instant = false) {
    cancelTap();
    zoomTarget = enabled ? 1 : 0;
    // Don't count a long gap before the click towards the zoom.
    zoomStart = performance.now();
    vel = wig = 0;
    if (still || instant) {
      zoom = zoomTarget;
      draw(ang);
    }
  }
  on(motion, "change", () => {
    still = motion.matches;
    if (!still) return;
    if (tw) cur = tw.n;
    tw = null;
    ang = aim ?? ang;
    aim = null;
    setZoom(zoomTarget);
  });
  // changing outfit is one full twirl, swapped while her back is turned
  async function wear(n) {
    cancelTap();
    const id = ++want;
    await load(n).all;
    if (dead || id !== want || (n === cur && !tw)) return;
    if (still) {
      cur = n;
      return;
    }
    aim = null;
    vel = 0;
    tw = { n, t: performance.now(), a: ang, done: false };
  }
  const hit = (e) => {
    const b = cv.getBoundingClientRect();
    const reach = BODY * scale * (zoomTarget ? 0.38 : 0.24);
    return Math.abs(e.clientX - b.left - b.width / 2) < reach;
  };
  const poke = () => {
      if (!still && !drag && !tw) wig = 1;
    },
    turnTo = (a) => {
      vel = 0;
      if (still) ang = a;
      else aim = a;
    };
  let pendingTap;
  function cancelTap() {
    clearTimeout(pendingTap?.timer);
    pendingTap = undefined;
  }
  // Handle mouse, pen and touch together. A second nearby tap replaces
  // the poke so a double tap never starts a wiggle or a speech line.
  function tap(e) {
    const previous = pendingTap;
    cancelTap();
    if (
      previous &&
      previous.type === e.pointerType &&
      Math.hypot(previous.x - e.clientX, previous.y - e.clientY) < 26
    ) {
      onToggleZoom();
      return;
    }
    pendingTap = {
      type: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        pendingTap = undefined;
        poke();
        onPoke?.();
      }, 300),
    };
  }
  cv.addEventListener("wheel", (event) => {
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const inward = event.deltaY < 0;
    if (!inward && !zoomTarget && !zoom) return;
    // Leave transparent space around the doll available for page scrolling.
    const x = Math.floor(event.offsetX * cv.width / W);
    const y = Math.floor(event.offsetY * cv.height / H);
    if (!g.getImageData(x, y, 1, 1).data[3]) return;
    event.preventDefault();
    if (inward !== Boolean(zoomTarget)) onToggleZoom();
  }, { passive: false, signal: stop.signal });
  on(cv, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || !hit(e) || tw) return;
    drag = { id: e.pointerId, x: e.clientX, a: ang, far: 0, lx: e.clientX, lt: e.timeStamp };
    vel = 0;
    aim = null;
    cv.setPointerCapture(e.pointerId);
  });
  on(cv, "pointermove", (e) => {
    if (!drag) {
      cv.style.cursor = hit(e) ? "grab" : "";
      return;
    }
    if (e.pointerId !== drag.id) return;
    cv.style.cursor = "grabbing";
    const dx = e.clientX - drag.x,
      dt = Math.max(1, e.timeStamp - drag.lt);
    drag.far = Math.max(drag.far, Math.abs(dx));
    if (drag.far < 4) return;
    if (pendingTap) cancelTap();
    ang = drag.a + dx * 0.6;
    vel = vel * 0.6 + (((e.clientX - drag.lx) * 0.6) / dt) * 400;
    drag.lx = e.clientX;
    drag.lt = e.timeStamp;
  });
  const up = (e) => {
    if (drag?.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    cv.style.cursor = "";
    if (e.type === "pointercancel") {
      cancelTap();
      vel = 0;
      return;
    }
    if (d.far < 4) return tap(e);
    if (still || e.timeStamp - d.lt > 90) vel = 0;
    vel = Math.max(-900, Math.min(900, vel));
  };
  on(cv, "pointerup", up);
  on(cv, "pointercancel", up);
  on(st, "keydown", (e) => {
    if (e.target !== cv && !zoomTarget) return;
    const k = { ArrowLeft: -30, ArrowRight: 30 }[e.key];
    if (k) {
      e.preventDefault();
      turnTo((aim ?? ang) + k);
    } else if (e.key === "Home") {
      e.preventDefault();
      turnTo(ang - norm(ang));
    }
  });
  on(hint, "click", () => turnTo(ang - norm(ang)));
  let pt = performance.now();
  let zoomStart = pt;
  function tick(n) {
    const elapsed = Math.max(0, n - pt);
    if (zoom !== zoomTarget) {
      const advance = Math.max(0, n - Math.max(zoomStart, pt)) / 500;
      zoom = zoomTarget ? Math.min(1, zoom + advance) : Math.max(0, zoom - advance);
    }
    const dt = Math.min(0.033, elapsed / 1000);
    pt = n;
    let a = ang;
    if (tw) {
      const k = Math.min(1, (n - tw.t) / 950),
        e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
      a = tw.a + 360 * e;
      if (!tw.done && (Math.abs(norm(a)) > 150 || k > 0.6)) {
        tw.done = true;
        cur = tw.n;
      }
      if (k >= 1) {
        tw = null;
        a = ang;
      }
    } else if (!drag) {
      if (aim != null) {
        ang += (aim - ang) * Math.min(1, dt * 9);
        if (Math.abs(aim - ang) < 0.1) {
          ang = aim;
          aim = null;
        }
      } else if (Math.abs(vel) > 4) {
        ang += vel * dt;
        vel *= Math.exp(-dt * 3.2);
      } else vel = 0;
      a = ang;
    }
    wig = Math.max(0, wig - dt * 1.6);
    if (wig) a += Math.sin((1 - wig) * Math.PI * 4) * wig * 9;
    draw(a);
    const deg = Math.round(norm(ang)),
      w = frameIndex(ang) ? "face front" : "drag to turn me";
    if (w !== said) {
      said = w;
      hint.textContent = w;
      hint.disabled = w !== "face front";
    }
    cv.setAttribute("aria-valuenow", deg);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  const ready = load(first).all.then(async () => {
    for (const n of others) if (!dead) await load(n).all;
  });
  return {
    wear,
    setZoom,
    ready,
    first: sets[first].front,
    destroy() {
      dead = true;
      cancelTap();
      cancelAnimationFrame(raf);
      ro.disconnect();
      stop.abort();
      for (const k in sets) delete sets[k];
    },
  };
}
