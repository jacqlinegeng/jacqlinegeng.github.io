import { reducedMotion } from "./appearance";
import "./about.css";

const msPerCharacter = 14;
interface Profile {
  lines: string[];
  tags: [string, string][];
}

let firstAboutVisit = true;

export function renderProfile(box: HTMLElement, profile: Profile, links: Record<string, string>) {
  box.innerHTML = `<div class="editor">
    <div class="edHead"><span class="file">about.ts</span>
    <button type="button" class="motionBtn">Skip animation</button>
    <button type="button" class="previewBtn" aria-pressed="false">Preview</button></div>
    <div class="snippet"></div>
    <div class="bioPreview" hidden></div>
    </div><div class="locationTags"></div>`;
  const code = box.querySelector<HTMLElement>(".snippet")!,
    preview = box.querySelector<HTMLElement>(".bioPreview")!;
  const motion = box.querySelector<HTMLButtonElement>(".motionBtn")!,
    view = box.querySelector<HTMLButtonElement>(".previewBtn")!;
  function add<T extends keyof HTMLElementTagNameMap>(parent: Element, tag: T, cls: string, text = "") {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  for (const [key, value] of profile.tags) {
    const tag = add(box.lastElementChild!, "span", "");
    add(tag, "small", "", key);
    tag.append(value);
  }
  function line(depth: number, ...parts: [string, string][]) {
    const row = add(code, "div", "codeLine indent" + depth);
    for (const [type, text] of parts) add(row, "span", type, text);
    return row;
  }
  function linked(parent: Element, text: string) {
    while (text) {
      const key = Object.keys(links)
        .filter((k) => k && text.includes(k))
        .sort((a, b) => text.indexOf(a) - text.indexOf(b))[0];
      if (!key) {
        parent.append(text);
        break;
      }
      const i = text.indexOf(key);
      parent.append(text.slice(0, i));
      const a = add(parent, "a", "", key);
      a.href = links[key];
      a.target = "_blank";
      a.rel = "noopener";
      text = text.slice(i + key.length);
    }
  }
  line(
    0,
    ["keyword", "function "],
    ["fn", "introduce"],
    ["paren", "() "],
    ["brace", "{"],
  );
  line(
    1,
    ["keyword", "const "],
    ["variable", "bio"],
    ["op", " = "],
    ["bracket", "["],
  );
  profile.lines.forEach((text, i) => {
    const row = line(2);
    linked(row, JSON.stringify(text));
    if (i < profile.lines.length - 1) add(row, "span", "op", ",");
    const paragraph = add(preview, i === 0 ? "h2" : "div", text ? "" : "gap");
    linked(paragraph, text);
    if (i >= 4) paragraph.classList.add("emphasis");
  });
  line(1, ["bracket", "]"], ["op", ";"]);
  line(
    1,
    ["keyword", "return "],
    ["variable", "bio"],
    ["op", "."],
    ["fn", "join"],
    ["paren", "("],
    ["string", '"\\n"'],
    ["paren", ")"],
    ["op", ";"],
  );
  line(0, ["brace", "}"]);

  // Keep the original DOM intact, including links and natural word wrapping.
  // During typing, a hidden text tail reserves the final space on each line.
  let frame = 0,
    running = false;
  function finish() {
    cancelAnimationFrame(frame);
    running = false;
    code.removeAttribute("inert");
    code.querySelectorAll(".tail").forEach((t) => t.replaceWith(t.textContent ?? ""));
    code.querySelectorAll(".caret").forEach((c) => c.remove());
    code.normalize();
    code
      .querySelectorAll(".current")
      .forEach((r) => r.classList.remove("current"));
    preview.hidden = true;
    motion.textContent = "Replay";
  }
  function play() {
    if (running) return;
    running = true;
    motion.textContent = "Skip animation";
    code.inert = true;
    preview.hidden = false;
    preview.classList.add("srOnly");
    const caret = document.createElement("i");
    caret.className = "caret";
    const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    const pieces: { node: Text; row: Element; text: string; at: number; tail: HTMLElement }[] = [];
    let at = 0;
    // Collect text before inserting tails so the walker never visits them.
    for (let node = walker.nextNode() as Text; node; node = walker.nextNode() as Text) {
      if (!node.length) continue;
      const row = node.parentElement!.closest(".codeLine")!;
      if (pieces.length && pieces[pieces.length - 1].row !== row) at += 58;
      const tail = document.createElement("span");
      tail.className = "tail";
      tail.textContent = node.data;
      pieces.push({ node, row, text: node.data, at, tail });
      at += node.length * msPerCharacter;
    }
    for (const part of pieces) {
      part.node.data = "";
      part.node.after(part.tail);
    }
    let i = 0;
    let active: Element | undefined;
    const start = performance.now();
    function tick(now: number) {
      if (!code.isConnected) return;
      const elapsed = now - start;
      while (i < pieces.length) {
        const p = pieces[i];
        if (elapsed < p.at) break;
        if (active !== p.row) {
          active?.classList.remove("current");
          active = p.row;
          active.classList.add("current");
        }
        const n = Math.min(
          p.text.length,
          Math.floor((elapsed - p.at) / msPerCharacter) + 1,
        );
        p.node.data = p.text.slice(0, n);
        p.tail.textContent = p.text.slice(n);
        p.node.after(caret);
        if (n < p.text.length) break;
        i++;
      }
      if (i === pieces.length) finish();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  motion.onclick = () => (running ? finish() : play());
  view.onclick = () => {
    if (running) finish();
    const read = !code.hidden;
    preview.classList.remove("srOnly");
    code.hidden = read;
    preview.hidden = !read;
    motion.hidden = read;
    view.setAttribute("aria-pressed", String(read));
    view.textContent = read ? "View code" : "Preview";
  };
  if (firstAboutVisit && !reducedMotion.matches) play();
  else finish();
  firstAboutVisit = false;
}
