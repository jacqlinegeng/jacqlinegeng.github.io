import { reducedMotion } from "./appearance";
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/courier-prime/latin-400-italic.css";
import "@fontsource/courier-prime/latin-700.css";
import "./writing.css";

interface Note {
  title: string;
  date: string;
  kind: "essay" | "journal" | "build log";
  preview: string;
  body: (string | { quote: string })[];
}

// Where each key sits in the render: left, top, width and height as
// percentages of the machine. Each one is a window onto the "keys down" render.
const keyRects: Record<string, number[]> = {
  "⇥": [9.8, 61.7, 6, 6.9], "1": [15.6, 61.7, 5.9, 6.9], "2": [21.4, 61.7, 5.8, 6.9], "3": [27.1, 61.7, 5.7, 6.9], "4": [32.9, 61.7, 5.6, 6.9], "5": [38.7, 61.7, 5.5, 6.9], "6": [44.4, 61.7, 5.3, 6.9], "7": [50.2, 61.7, 5.3, 6.9], "8": [55.9, 61.7, 5.5, 6.9], "9": [61.5, 61.7, 5.6, 6.9], "0": [67.2, 61.7, 5.7, 6.9], "-": [72.8, 61.7, 5.8, 6.9], "=": [78.5, 61.7, 5.9, 6.9], "←": [84.1, 61.7, 6, 6.9],
  "Q": [13.6, 67.8, 6, 7], "W": [19.7, 67.8, 5.9, 7], "E": [25.8, 67.8, 5.8, 7], "R": [32, 67.8, 5.7, 7], "T": [38.1, 67.8, 5.5, 7], "Y": [44.2, 67.8, 5.4, 7], "U": [50.4, 67.8, 5.4, 7], "I": [56.4, 67.8, 5.5, 7], "O": [62.4, 67.8, 5.7, 7], "P": [68.4, 67.8, 5.8, 7], "[": [74.4, 67.8, 5.9, 7], "]": [80.4, 67.8, 6, 7],
  "A": [15.6, 74, 6.1, 7], "S": [21.9, 74, 5.9, 7], "D": [28.3, 74, 5.8, 7], "F": [34.6, 74, 5.7, 7], "G": [40.9, 74, 5.5, 7], "H": [47.3, 74, 5.5, 7], "J": [53.5, 74, 5.5, 7], "K": [59.7, 74, 5.7, 7], "L": [65.9, 74, 5.8, 7], ";": [72.1, 74, 5.9, 7], "'": [78.3, 74, 6.1, 7],
  "⇧": [9.1, 80.3, 9.2, 7.1], "Z": [18.4, 80.3, 6.1, 7.1], "X": [24.8, 80.3, 5.9, 7.1], "C": [31.2, 80.3, 5.8, 7.1], "V": [37.6, 80.3, 5.7, 7.1], "B": [44, 80.3, 5.5, 7.1], "N": [50.4, 80.3, 5.5, 7.1], "M": [56.7, 80.3, 5.7, 7.1], ",": [63, 80.3, 5.8, 7.1], ".": [69.2, 80.3, 5.9, 7.1], "/": [75.5, 80.3, 6.1, 7.1], "↵": [81.8, 80.3, 9.2, 7.1],
  " ": [26.6, 86.8, 46.8, 6.7],
};

// The carriage sits behind the live sheet and the body in front of it, so the
// paper can travel between the two renders.
function typewriter() {
  return `<div class="tw-machine">
    <div class="tw-layer tw-carriage"></div>
    <div class="tw-feed">
      <button class="tw-sheet" disabled><span>pick a card to read</span></button>
    </div>
    <div class="tw-layer tw-body"></div>
    <div class="tw-keys" aria-hidden="true">
      ${Object.entries(keyRects).map(([key, [x, y, w, h]]) =>
        `<i data-key="${key}" style="--x:${x};--y:${y};--w:${w};--h:${h}"></i>`).join("")}
    </div>
    <button class="tw-skip" hidden>skip »</button>
  </div>`;
}

const kinds = { all: "all", essay: "essays", journal: "journals", "build log": "build logs" };

function fontSwitch() {
  return `<div class="writing-font" role="group" aria-label="Reading font">
    <button data-font="retro">retro</button><button data-font="modern">modern</button>
  </div>`;
}

function drawer(notes: Note[]) {
  return `<section class="writing-index" aria-label="Index cards">
    <div class="writing-options">
      ${fontSwitch()}
      <button class="writing-motion" role="switch" aria-label="Animations">animations <span></span></button>
    </div>
    <div class="writing-drawer">
      <div class="writing-filters" role="group" aria-label="Filter notes">
        ${Object.entries(kinds).map(([kind, label]) =>
          `<button data-kind="${kind}" aria-pressed="${kind === "all"}">${label}</button>`).join("")}
      </div>
      <div class="writing-cards">
        ${notes.map(n => `<button class="writing-card" data-kind="${n.kind}" aria-label="${n.title}, ${n.kind}, ${n.date}">
          <span class="writing-tab" aria-hidden="true"></span>
          <strong>${n.title}</strong>
        </button>`).join("")}
      </div>
      <div class="writing-handle">
        <span role="status"></span>
      </div>
    </div>
  </section>`;
}

function slug(note: Note) {
  return note.title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function reader(note: Note, previous: Note, next: Note, substack: string) {
  return `<nav aria-label="Reading controls" class="writing-tools">
    <a href="#writing">← back to all notes</a>${fontSwitch()}
  </nav>
  <article class="writing-paper" data-kind="${note.kind}">
    <div class="writing-date">${note.date} · ${note.kind}</div>
    <h1 tabindex="-1">${note.title}</h1>
    ${note.body.map(b => typeof b === "string" ? `<p>${b}</p>` : `<blockquote>${b.quote}</blockquote>`).join("")}
    <footer>filed under ${note.kind} · read more at <a href="${substack}" target="_blank" rel="noopener">${new URL(substack).hostname}</a></footer>
  </article>
  <nav aria-label="Browse notes" class="writing-neighbors">
    <a href="#writing/${slug(previous)}" title="${previous.title}">← previous</a>
    <a href="#writing/${slug(next)}" title="${next.title}">next →</a>
  </nav>`;
}

function preference(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    // Keep the in-memory setting when storage isn't available.
  }
}

// One clock drives the feed, keystrokes and lift. Normalize the variable
// intervals so longer previews still finish within the same time budget.
function typeNote(machine: HTMLElement, note: Note, open: () => void) {
  const paper = machine.querySelector<HTMLButtonElement>(".tw-sheet")!;
  const skip = machine.querySelector<HTMLButtonElement>(".tw-skip")!;
  const keys = new Map([...machine.querySelectorAll<HTMLElement>("[data-key]")].map(key => [key.dataset.key!, key]));
  const text = note.title + "\n" + note.preview;
  let weight = 0;
  const beats = Array.from(text, char => {
    weight += char === "\n" ? 7 : /[,.]/.test(char) ? 3 : .65 + Math.random() * .8;
    return weight;
  });
  const title = document.createElement("strong");
  const preview = document.createElement("span");
  paper.replaceChildren(title, preview);
  title.ariaHidden = preview.ariaHidden = "true";
  paper.setAttribute("aria-label", `Open ${note.title} now`);
  paper.dataset.kind = note.kind;
  paper.style.transform = "translateY(105%)";
  paper.disabled = false;
  skip.hidden = false;
  skip.focus({ preventScroll: true });
  const bounds = machine.getBoundingClientRect();
  if (bounds.top < machine.closest(".content")!.getBoundingClientRect().top || bounds.top + bounds.height * .4 > innerHeight) {
    machine.scrollIntoView({ block: "start", behavior: "instant" });
  }
  let frame: number;
  let typed = 0;
  const pressed = new Set<HTMLElement>();
  function releaseKeys() {
    pressed.forEach(key => key.classList.remove("pressed"));
    pressed.clear();
  }
  const start = performance.now();
  function tick(now: number) {
    const elapsed = now - start;
    if (elapsed >= 2390) return open();
    const feed = Math.max(0, 1 - elapsed / 320);
    const lift = Math.max(0, (elapsed - 2160) / 230);
    const progress = (elapsed - 320) / 1760;
    let end = typed;
    while (end < beats.length && beats[end] <= progress * weight) end++;
    if (end !== typed) {
      title.textContent = note.title.slice(0, end);
      preview.textContent = note.preview.slice(0, Math.max(0, end - note.title.length - 1));
      releaseKeys();
      for (const char of text.slice(typed, end)) {
        const key = keys.get(char === "\n" ? "↵" : char.toUpperCase());
        if (key) {
          key.classList.add("pressed");
          pressed.add(key);
        }
      }
      typed = end;
    }
    if (elapsed > 2110) releaseKeys();
    const nudge = typed % 2 ? .65 : 0;
    paper.style.transform = `translateY(${105 * feed ** 2 - 22 * lift ** 2 - nudge}%) scale(${1 + .18 * lift ** 2})`;
    if (lift) machine.style.setProperty("--hardware", String(1 - lift ** 2));
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  function escape(event: KeyboardEvent) {
    if (event.key === "Escape") open();
  }
  document.addEventListener("keydown", escape);
  skip.onclick = paper.onclick = open;

  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("keydown", escape);
    releaseKeys();
    machine.style.removeProperty("--hardware");
    paper.style.transform = "";
    skip.hidden = paper.disabled = true;
    skip.onclick = paper.onclick = null;
    paper.removeAttribute("aria-label");
    delete paper.dataset.kind;
    paper.innerHTML = "<span>pick a card to read</span>";
  };
}

export function renderWriting(container: HTMLElement, notes: Note[], links: { substack: string }) {
  container.innerHTML = `<div class="page writing-page">
    <div class="writing-list">
      <div class="page-eyebrow">field notes</div>
      <h1 class="page-title">Writing</h1>
      <p class="page-sub">Essays and journal entries on building, attention, and first principles. Longer pieces live on <a href="${links.substack}" target="_blank" rel="noopener">Substack</a>.</p>
      <div class="writing-desk">${typewriter()}${drawer(notes)}</div>
    </div>
    <div class="writing-reader" hidden></div>
  </div>`;

  const page = container.querySelector<HTMLElement>(".writing-page")!;
  const content = page.closest<HTMLElement>(".content")!;
  const list = page.querySelector<HTMLElement>(".writing-list")!;
  const view = page.querySelector<HTMLElement>(".writing-reader")!;
  const machine = page.querySelector<HTMLElement>(".tw-machine")!;
  const motion = page.querySelector<HTMLButtonElement>(".writing-motion")!;
  const stack = page.querySelector<HTMLElement>(".writing-cards")!;
  const cards = [...stack.querySelectorAll("button")];
  const filters = [...page.querySelectorAll<HTMLButtonElement>(".writing-filters button")];
  const count = page.querySelector<HTMLElement>(".writing-handle span")!;
  let font = preference("writing-font") === "modern" ? "modern" : "retro";
  let animate = preference("writing-animations") !== "off";
  let cancel: (() => void) | undefined;
  let selected = -1;

  function updateFont() {
    const top = content.scrollTop;
    page.dataset.type = font;
    page.querySelectorAll<HTMLButtonElement>("[data-font]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.font === font));
      button.onclick = () => {
        font = button.dataset.font!;
        preference("writing-font", font);
        updateFont();
      };
    });
    content.scrollTop = top;
  }

  function updateMotion() {
    const enabled = animate && !reducedMotion.matches;
    motion.disabled = reducedMotion.matches;
    motion.setAttribute("aria-checked", String(enabled));
    motion.querySelector("span")!.textContent = enabled ? "on" : "off";
    page.classList.toggle("still", !enabled);
    if (!enabled && cancel) openNote();
  }
  motion.onclick = () => {
    animate = !animate;
    preference("writing-animations", animate ? "on" : "off");
    updateMotion();
  };

  function filter(button: HTMLButtonElement) {
    filters.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    const kind = button.dataset.kind;
    cards.forEach(card => card.hidden = kind !== "all" && card.dataset.kind !== kind);
    const total = cards.filter(card => !card.hidden).length;
    count.textContent = `${total} note${total === 1 ? "" : "s"}`;
  }
  filters.forEach(button => button.onclick = () => filter(button));
  function stop() {
    cancel?.();
    cancel = undefined;
    cards[selected]?.removeAttribute("aria-current");
  }

  function openNote() {
    history.pushState(null, "", "#writing/" + slug(notes[selected]));
    sync();
  }

  cards.forEach((card, index) => {
    card.onclick = () => {
      stop();
      selected = index;
      card.setAttribute("aria-current", "true");
      if (animate && !reducedMotion.matches) cancel = typeNote(machine, notes[index], openNote);
      else openNote();
    };
  });

  function sync() {
    stop();
    const index = notes.findIndex(n => location.hash === "#writing/" + slug(n));
    view.hidden = index < 0;
    list.hidden = !view.hidden;
    if (view.hidden) {
      if (location.hash !== "#writing") history.replaceState(null, "", "#writing");
      view.replaceChildren();
      // Reopen the full drawer before restoring focus, even after a filtered selection.
      filter(filters[0]);
      if (cards[selected]) {
        content.scrollTop = 0;
        cards[selected].focus({ preventScroll: true });
      }
      selected = -1;
    } else {
      selected = index;
      const previous = notes[(index - 1 + notes.length) % notes.length];
      const next = notes[(index + 1) % notes.length];
      view.innerHTML = reader(notes[index], previous, next, links.substack);
      content.scrollTop = 0;
      view.querySelector("h1")!.focus({ preventScroll: true });
    }
    updateFont();
  }

  updateMotion();
  reducedMotion.addEventListener("change", updateMotion);
  sync();
  return {
    sync,
    destroy() {
      stop();
      reducedMotion.removeEventListener("change", updateMotion);
      page.remove();
    }
  };
}
