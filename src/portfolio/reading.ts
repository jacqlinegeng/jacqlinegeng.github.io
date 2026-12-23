import { reducedMotion } from "./appearance";
import "./reading.css";

interface Book {
  t: string;
  a: string;
  p: number;
  s: "reading" | "done" | "want";
  c: string;
  n: string;
  done?: string;
}

// Keep featured covers facing out if the reading list is reordered.
const featured = new Set([
  "AI Engineering", "The Algebra of Wealth", "The Nvidia Way", "Thinking, Fast and Slow",
  "Atomic Habits", "The Defining Decade", "Zero to One",
]);

function prepareGrain() {
  const root = document.documentElement;
  if (root.style.getPropertyValue("--grain")) return;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 120;
  const context = tile.getContext("2d");
  if (!context) return;
  const noise = context.createImageData(tile.width, tile.height);
  for (let i = 0; i < noise.data.length; i += 4) {
    const shade = Math.random() * 255;
    noise.data.set([shade, shade, shade, 14], i);
  }
  context.putImageData(noise, 0, 0);
  root.style.setProperty("--grain", "url(" + tile.toDataURL() + ")");
}

const colors = [
  "#3f5149",
  "#76627e",
  "#964f3e",
  "#394c63",
  "#77583f",
  "#465766",
  "#586755",
  "#904c55",
  "#5e5676",
  "#356362",
  "#946737",
  "#404057",
];
function binding(b: Book, i: number) {
  const v = document.createElement("div");
  v.className = "volume";
  v.style.setProperty("--cloth", colors[i % colors.length]);
  v.style.setProperty("--height", 195 + ((i * 23 + 17) % 37) + "px");
  v.style.setProperty("--width", 39 + ((i * 7) % 12) + "px");
  const face = document.createElement("div");
  face.className = "cover";
  const title = document.createElement("b");
  title.textContent = b.t;
  face.append(title);
  const author = document.createElement("em");
  author.textContent = b.a;
  face.append(author);
  if (b.c) {
    const image = new Image();
    image.alt = "";
    image.src = b.c;
    image.onerror = () => image.remove();
    face.append(image);
  }
  const spine = document.createElement("div");
  spine.className = "binding";
  const label = document.createElement("span");
  label.textContent = b.t;
  label.style.fontSize =
    b.t.length > 28 ? "13px" : b.t.length > 20 ? "15px" : "18px";
  spine.append(label);
  v.append(face, spine);
  return v;
}
export function renderReading(el: HTMLElement, books: Book[]) {
  prepareGrain();
  const groups = [
    { label: "currently reading", books: books.filter(b => b.s === "reading") },
    { label: "finished", books: books.filter(b => b.s === "done") },
    { label: "want to read", books: books.filter(b => b.s === "want") },
  ];
  el.innerHTML = `
    <div class="page library">
      <div class="page-eyebrow">currently on my desk</div>
      <h1 class="page-title">Reading</h1>
      <p class="page-sub">${books.length} books logged · ${groups[0].books.length} in progress · ${groups[1].books.length} finished. A reading journal kept honestly.</p>
    </div>`;
  const page = el.querySelector<HTMLElement>(".library")!;
  for (const group of groups) {
    if (!group.books.length) continue;
    const section = document.createElement("div");
    section.className = "read-sec";
    section.innerHTML = `
      <div class="read-h">
        <span class="lbl">${group.label}</span><span class="ct">${group.books.length}</span>
        <span class="rule"></span><button class="expand-btn" aria-expanded="false">expand</button>
      </div>
      <div class="case"></div>`;
    page.append(section);
    const rack = section.querySelector<HTMLElement>(".case")!;
    const toggle = section.querySelector("button")!;
    const slots = group.books.map(book => {
      const slot = document.createElement("button");
      const displayed = featured.has(book.t);
      slot.className = displayed ? "slot displayed" : "slot";
      const volume = binding(book, books.indexOf(book));
      const width = volume.style.getPropertyValue("--width");
      slot.style.setProperty("--size", width);
      slot.style.setProperty("--tall", volume.style.getPropertyValue("--height"));
      slot.append(volume);
      slot.title = book.t + " — " + book.a;
      slot.setAttribute("aria-label", slot.title);
      slot.setAttribute("aria-haspopup", "dialog");
      slot.onclick = () => takeBook(slot, book);
      return { slot, width: displayed ? 140 : parseInt(width) };
    });

    // Reflow only when the available width changes, keeping each book on one plank.
    let lastWidth = 0;
    function layout() {
      const width = section.clientWidth;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      rack.replaceChildren();
      let row: HTMLElement | undefined;
      let used = 0;
      for (const book of slots) {
        if (!row || used + book.width > width - 41) {
          row = document.createElement("div");
          row.className = "plank";
          rack.append(row);
          used = 0;
        }
        row.append(book.slot);
        used += book.width + 3;
      }
      toggle.hidden = rack.children.length <= 1;
    }
    const watch = new ResizeObserver(() => {
      if (!page.isConnected) watch.disconnect();
      else layout();
    });
    watch.observe(section);
    layout();
    toggle.onclick = () => {
      const expanded = rack.classList.toggle("all");
      toggle.textContent = expanded ? "collapse" : "expand";
      toggle.setAttribute("aria-expanded", String(expanded));
    };
  }
}

function takeBook(slot: HTMLButtonElement, b: Book) {
  const dlg = document.createElement("dialog");
  dlg.className = "reader";
  dlg.setAttribute("aria-label", b.t);
  dlg.innerHTML =
    '<div class="inside"><div class="destination"></div><div class="details"><div class="status"></div><h2></h2><p class="author"></p><div class="track"><i></i></div><blockquote></blockquote><button class="btn primary">Return to shelf</button></div></div>';
  const label =
    b.s === "reading"
      ? b.p + "% through"
      : b.s === "done"
        ? "finished " + (b.done || "")
        : "want to read";
  dlg.querySelector(".status")!.textContent = label;
  dlg.querySelector("h2")!.textContent = b.t;
  dlg.querySelector(".author")!.textContent = b.a;
  dlg.querySelector("blockquote")!.textContent = b.n ? "“" + b.n + "”" : "";
  dlg.querySelector<HTMLElement>(".track")!.hidden = b.s !== "reading";
  dlg.querySelector<HTMLElement>(".track i")!.style.width = b.p + "%";
  const v = slot.firstElementChild!.cloneNode(true) as HTMLElement,
    target = dlg.querySelector(".destination")!;
  document.body.append(dlg);
  dlg.showModal();
  target.append(v);
  const start = slot.getBoundingClientRect(),
    end = target.getBoundingClientRect();
  const height = parseInt(v.style.getPropertyValue("--height")),
    scale = Math.min(end.width / 140, end.height / height);
  const x = start.left - end.left,
    y = start.bottom - end.top - height,
    angle = slot.classList.contains("displayed") ? 0 : 90;
  const style = (x: number, y: number, angle: number, scale: number) =>
    `translate3d(${x}px, ${y}px, 0) rotateY(${angle}deg) scale(${scale})`;
  const frames = [
    { transform: style(x, y, angle, 1) },
    { transform: style(x, y - 19, angle * 0.85, 1.08), offset: 0.27 },
    {
      transform: style(
        (end.width - 140 * scale) / 2,
        (end.height - height * scale) / 2,
        0,
        scale,
      ),
    },
  ];
  slot.style.visibility = "hidden";
  const motion = v.animate(frames, {
    duration: reducedMotion.matches ? 1 : 740,
    easing: "cubic-bezier(.34,.04,.19,1)",
    fill: "both",
  });
  dlg.onclose = () => {
    slot.style.visibility = "";
    dlg.remove();
    if (slot.isConnected) slot.focus({ preventScroll: true });
  };
  function close() {
    if (dlg.classList.contains("returning")) return;
    dlg.classList.add("returning");
    motion.reverse();
    motion.playbackRate = -1.35;
    motion.finished.then(() => dlg.close(), () => dlg.close());
  }
  dlg.oncancel = event => {
    event.preventDefault();
    close();
  };
  dlg.onclick = event => {
    if (event.target === dlg || event.target === dlg.querySelector("button")) close();
  };
}
