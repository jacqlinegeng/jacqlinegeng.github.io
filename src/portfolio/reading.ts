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

const pageSize = 18;
// Dock-style magnification: covers grow by `peak` at the front, fading to nothing `reach` books away.
// Covers are laid out at full magnified size in CSS and scaled down, so the front one stays sharp.
const magnify = { peak: 1.25, reach: 2, width: 132 };
const years = ["all", "2026", "2025", "2024", "2023", "2022", "2021"];
const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const wrap = (i: number, length: number) => ((i % length) + length) % length;
const count = (n: number) => n + (n === 1 ? " book" : " books");

function finishedDate(book: Book) {
  if (!book.done) return 0;
  const [month, year] = book.done.toLowerCase().split(" ");
  return Number(year) * 12 + months.indexOf(month);
}

function progress(book: Book) {
  if (book.s === "done") return book.done ?? "";
  return book.s === "reading" ? book.p + "%" : "";
}

// Keep the order within each group, distributing image covers around the circle.
function interleave(books: Book[]) {
  const images = books.filter(book => book.c);
  const textCovers = books.filter(book => !book.c);
  if (!images.length) return textCovers;
  const spacing = textCovers.length / images.length;
  const loop: Book[] = [];
  images.forEach((book, i) => {
    const start = Math.round(i * spacing);
    const end = Math.round((i + 1) * spacing);
    loop.push(book, ...textCovers.slice(start, end));
  });
  return loop;
}

const jackets = [
  ["#7f78bd", "#fff"], ["#ece3d0", "#3a3050"], ["#3d3859", "#e6e0ff"],
  ["#dfb6c0", "#472734"], ["#c3caec", "#2e2a55"], ["#5c7069", "#f4f1e6"],
  ["#8a5a6c", "#fff"], ["#cfdac7", "#2c3d33"],
];

function cover(book: Book, index: number) {
  const face = document.createElement("div");
  face.className = "book-cover";
  face.dataset.status = book.s;
  function typeset() {
    const jacket = document.createElement("div");
    jacket.className = "book-jacket";
    jacket.dataset.design = String(index % 4);
    const [paper, ink] = jackets[index * 3 % jackets.length];
    jacket.style.backgroundColor = paper;
    jacket.style.color = ink;
    const title = document.createElement("span");
    title.textContent = book.t;
    title.style.fontSize = book.t.length > 34 ? "17px" : book.t.length > 20 ? "20px" : "25px";
    const author = document.createElement("small");
    author.textContent = book.a;
    jacket.append(title, author);
    face.replaceChildren(jacket);
  }
  if (book.c) {
    const image = new Image();
    image.alt = "";
    image.draggable = false;
    image.onerror = typeset;
    face.append(image);
    image.src = book.c;
  } else typeset();
  return face;
}

function carousel(page: HTMLElement, books: Book[], signal: AbortSignal) {
  const loop = interleave(books);
  const area = page.querySelector<HTMLElement>(".reading-carousel")!;
  const track = area.querySelector<HTMLElement>(".reading-track")!;
  const controls = area.querySelector<HTMLElement>(".reading-controls")!;
  const [previous, toggle, next] = controls.querySelectorAll("button");
  const caption = area.querySelector<HTMLElement>(".reading-caption")!;
  const status = caption.querySelector<HTMLElement>(".reading-status")!;
  const labels = { done: "finished", reading: "reading", want: "not started" };
  const covers = loop.map(cover);
  track.append(...covers);
  area.hidden = !loop.length;
  controls.hidden = loop.length < 2;

  let position = 0;
  let target = 0;
  let current: Book | undefined;
  let frame = 0;
  let timer = 0;
  let resumeAt = 0;
  let paused = false;
  let hovering = false;
  let drag: { id: number; x: number; start: number; book?: Book } | undefined;

  function describe(book: Book) {
    if (book === current) return;
    current = book;
    caption.querySelector("h2")!.textContent = book.t;
    caption.querySelector(".reading-author")!.textContent = book.a;
    caption.querySelector("p")!.textContent = book.n;
    status.dataset.status = book.s;
    status.style.setProperty("--progress", book.p + "%");
    status.firstElementChild!.textContent = labels[book.s];
    status.lastElementChild!.textContent = progress(book);
  }

  // A fractional position lets the same perspective follow the pointer and the glide.
  function draw(value: number) {
    position = value;
    const half = loop.length / 2;
    covers.forEach((face, i) => {
      const offset = wrap(i - position + half, loop.length) - half;
      const distance = Math.abs(offset);
      const hidden = distance > 7;
      if (face.hidden !== hidden) face.hidden = hidden;
      if (hidden) return;
      const turn = Math.max(-1, Math.min(1, offset));
      const near = Math.min(distance, magnify.reach);
      const angle = Math.PI * near / magnify.reach;
      const swell = (1 + Math.cos(angle)) / 2;
      const scale = (1 + (magnify.peak - 1) * swell) / magnify.peak;
      // The area under the swell is the room the magnified covers need, so the others slide aside by that much.
      const room = (near + Math.sin(angle) * magnify.reach / Math.PI) / 2;
      const push = Math.sign(offset) * room * magnify.width * (magnify.peak - 1);
      const x = turn * 122 + (offset - turn) * 78 + push;
      const z = -Math.abs(turn) * 120;
      face.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${-turn * 42}deg) scale(${scale})`;
      face.style.zIndex = String(Math.round(1000 - distance * 100));
    });
    if (loop.length) describe(loop[wrap(Math.round(position), loop.length)]);
  }

  function schedule() {
    clearTimeout(timer);
    if (paused || hovering || drag || document.hidden || reducedMotion.matches || loop.length < 2 || frame) return;
    timer = window.setTimeout(() => glide(target + 1), Math.max(850, resumeAt - performance.now()));
  }

  function glide(to: number) {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    target = to;
    const start = position;
    const now = performance.now();
    const duration = Math.min(1200, 400 + Math.abs(to - start) * 50);
    function tick(time: number) {
      const t = reducedMotion.matches || start === to ? 1 : Math.min(1, Math.max(0, time - now) / duration);
      const eased = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
      draw(start + (to - start) * eased);
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
      if (!frame) schedule();
    }
    tick(now);
  }

  function move(to: number) {
    resumeAt = performance.now() + 5000;
    glide(to);
  }

  function select(book: Book) {
    const index = loop.indexOf(book);
    move(index + Math.round((position - index) / loop.length) * loop.length);
  }

  function updatePlayback() {
    toggle.disabled = reducedMotion.matches;
    toggle.ariaLabel = paused || toggle.disabled ? "Play carousel" : "Pause carousel";
    toggle.classList.toggle("play", paused || toggle.disabled);
    caption.setAttribute("aria-live", paused || toggle.disabled ? "polite" : "off");
    schedule();
  }

  previous.onclick = () => move(target - 1);
  next.onclick = () => move(target + 1);
  toggle.onclick = () => {
    paused = !paused;
    resumeAt = 0;
    updatePlayback();
  };
  controls.onkeydown = event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(target + (event.key === "ArrowLeft" ? -1 : 1));
  };
  track.onpointerenter = event => {
    hovering = event.pointerType === "mouse";
    schedule();
  };
  track.onpointerleave = () => {
    hovering = false;
    schedule();
  };
  track.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || loop.length < 2) return;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    const face = (event.target as HTMLElement).closest<HTMLDivElement>(".book-cover");
    const book = face ? loop[covers.indexOf(face)] : undefined;
    drag = { id: event.pointerId, x: event.clientX, start: position, book };
    track.setPointerCapture(event.pointerId);
    track.classList.add("dragging");
  };
  track.onpointermove = event => {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    if (Math.abs(dx) > 4) drag.book = undefined;
    draw(drag.start + dx / 95);
  };
  function release(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    const book = drag.book;
    drag = undefined;
    track.classList.remove("dragging");
    if (event.type === "pointerup" && book) select(book);
    else move(Math.round(position));
  }
  track.onpointerup = track.onpointercancel = track.onlostpointercapture = release;
  document.addEventListener("visibilitychange", schedule, { signal });
  reducedMotion.addEventListener("change", updatePlayback, { signal });
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  });
  draw(0);
  updatePlayback();
  return (book: Book, reveal = true) => {
    select(book);
    if (reveal) area.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth" });
  };
}

function yearFilter(page: HTMLElement, totals: number[], change: (index: number) => void, signal: AbortSignal) {
  const filter = page.querySelector<HTMLElement>(".reading-filter")!;
  const trigger = filter.querySelector("button")!;
  const menu = filter.querySelector<HTMLElement>("[role=listbox]")!;
  let selected = 0;
  const options = years.map((year, index) => {
    const option = document.createElement("button");
    option.setAttribute("role", "option");
    option.tabIndex = -1;
    option.ariaSelected = String(index === selected);
    option.innerHTML = `${year} <small>${totals[index]}</small>`;
    option.onclick = () => {
      options[selected].ariaSelected = "false";
      selected = index;
      option.ariaSelected = "true";
      trigger.textContent = year;
      trigger.ariaLabel = "Year finished, " + year;
      close();
      change(index);
    };
    return option;
  });
  menu.append(...options);

  function open(index: number) {
    const opening = menu.hidden;
    menu.hidden = false;
    trigger.ariaExpanded = "true";
    if (opening) menu.scrollIntoView({ block: "nearest" });
    options[index].focus();
  }
  function close() {
    menu.hidden = true;
    trigger.ariaExpanded = "false";
    trigger.focus({ preventScroll: true });
  }
  trigger.onclick = () => menu.hidden ? open(selected) : close();
  filter.onkeydown = event => {
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    switch (event.key) {
      case "ArrowDown": open(menu.hidden ? selected : wrap(index + 1, years.length)); break;
      case "ArrowUp": open(menu.hidden ? selected : wrap(index - 1, years.length)); break;
      case "Home": open(0); break;
      case "End": open(years.length - 1); break;
      case "Escape": if (!menu.hidden) close(); break;
      case "Tab": if (!menu.hidden) close(); return;
      default: return; // Native buttons handle Enter and Space.
    }
    event.preventDefault();
  };
  document.addEventListener("click", event => {
    if (!menu.hidden && !filter.contains(event.target as Node)) close();
  }, { signal });
}

function bookRow(book: Book, select: (book: Book) => void) {
  const row = document.createElement("li");
  const button = document.createElement("button");
  button.onclick = () => select(book);
  const title = document.createElement("u");
  title.textContent = book.t;
  const author = document.createElement("span");
  author.textContent = book.a;
  const value = document.createElement("span");
  value.textContent = progress(book);
  button.append(title, author, document.createElement("i"), value);
  row.append(button);
  return row;
}

export function renderReading(container: HTMLElement, books: Book[]) {
  const finished = books.filter(book => book.s === "done").sort((a, b) => finishedDate(b) - finishedDate(a));
  const reading = books.filter(book => book.s === "reading").sort((a, b) => b.p - a.p);
  const lists = years.map(year => year === "all" ? [...finished, ...reading]
    : finished.filter(book => book.done?.endsWith(year)));

  container.innerHTML = `<div class="page reading-page">
    <div class="page-eyebrow">currently on my desk</div>
    <h1 class="page-title">reading</h1>
    <p class="page-sub">${count(books.length)}, ${finished.length} finished, but here's 
      <a href="#writing/why-i-read-half-of-books">why I read half of books</a></p>
    <section class="reading-carousel" aria-label="All books" aria-roledescription="carousel">
      <div class="reading-track" aria-hidden="true"></div>
      <div class="reading-controls" role="group" aria-label="Carousel controls">
        <button aria-label="Previous book">←</button>
        <button class="reading-playback"></button>
        <button aria-label="Next book">→</button>
      </div>
      <div class="reading-caption" aria-atomic="true">
        <h2></h2>
        <div class="reading-meta">
          <span class="reading-author"></span>
          <span class="reading-status"><span></span> <strong></strong></span>
        </div>
        <p></p>
      </div>
    </section>
    <section class="reading-index" aria-label="Finished and in progress">
      <div class="reading-bar">
        <div class="reading-filter">
          <button aria-label="Year finished, all" aria-haspopup="listbox" aria-expanded="false" aria-controls="reading-years">all</button>
          <div id="reading-years" role="listbox" aria-label="Year finished" hidden></div>
        </div>
        <span role="status"></span>
        <div class="reading-pager">
          <button aria-label="Previous page">←</button>
          <button aria-label="Next page">→</button>
        </div>
      </div>
      <ul class="reading-rows"></ul>
      <p class="reading-empty" hidden></p>
    </section>
  </div>`;

  const page = container.querySelector<HTMLElement>(".reading-page")!;
  const controller = new AbortController();
  const select = carousel(page, books, controller.signal);
  const summary = page.querySelector<HTMLElement>("[role=status]")!;
  const pager = page.querySelector<HTMLElement>(".reading-pager")!;
  const [previous, next] = pager.querySelectorAll("button");
  const rows = page.querySelector("ul")!;
  const empty = page.querySelector<HTMLElement>(".reading-empty")!;
  let year = 0;
  let number = 0;

  function show(index: number) {
    number = index;
    const list = lists[year];
    const pages = Math.ceil(list.length / pageSize);
    summary.textContent = count(list.length) + (pages > 1 ? `, ${number + 1} of ${pages}` : "");
    pager.hidden = pages <= 1;
    previous.disabled = number === 0;
    next.disabled = number >= pages - 1;
    const visible = list.slice(number * pageSize, (number + 1) * pageSize);
    rows.replaceChildren(...visible.map(book => bookRow(book, select)));
    empty.hidden = list.length > 0;
    if (!list.length) empty.textContent = year ? `nothing added for ${years[year]} yet` : "nothing added yet";
  }

  previous.onclick = () => show(number - 1);
  next.onclick = () => show(number + 1);
  yearFilter(page, lists.map(list => list.length), index => {
    year = index;
    show(0);
    if (year && lists[year].length) select(lists[year][0], false);
  }, controller.signal);
  show(0);
  return {
    destroy() {
      controller.abort();
      page.remove();
    }
  };
}
