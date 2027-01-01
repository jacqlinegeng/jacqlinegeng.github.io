import { contact } from "./content";
import type { startDoll } from "./doll-spin.js";
import "./contact.css";

type Outfit = (typeof contact.outfits)[number];

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text: string, action: () => void, className = "") {
  const node = element("button", className, text);
  node.type = "button";
  node.onclick = action;
  return node;
}

function createSentence(signal: AbortSignal) {
  const form = element("form", "nt2");
  form.innerHTML = `
    <p class="q">hi jacqline, i'm <input class="nm" aria-label="your name" placeholder="your name" autocomplete="name" maxlength="60"> and i'd love to <span class="pw">
      <button type="button" class="pk" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="pl" aria-label="what you would like to do">
        <span>build something together</span><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>
      </button>
      <span class="pl" id="pl" role="listbox" aria-label="what you would like to do">
        <span role="option" id="o0" aria-selected="true">build something together</span>
        <span role="option" id="o1" aria-selected="false">talk research</span>
        <span role="option" id="o2" aria-selected="false">invite you to speak</span>
        <span role="option" id="o3" aria-selected="false">just say hi</span>
      </span>
    </span></p>
    <div class="bar">
      <input class="ms" aria-label="your message" placeholder="add a line or two, if you like">
      <button class="snd" aria-label="open in my email app"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5"/></svg></button>
    </div>
    <p class="alt" aria-live="polite" aria-atomic="true"><span>opens your email app, or</span> <button type="button" id="gm">use gmail</button></p>`;

  const picker = form.querySelector<HTMLElement>(".pw");
  const trigger = form.querySelector<HTMLButtonElement>(".pk");
  const list = form.querySelector<HTMLElement>(".pl");
  const options = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'));
  let selected = 0, active = 0, changed = false;

  function mark(index: number) {
    active = (index + options.length) % options.length;
    options.forEach((option, i) => option.classList.toggle("on", i === active));
    trigger.setAttribute("aria-activedescendant", options[active].id);
  }

  function positionList() {
    if (!picker.classList.contains("open")) return;
    const bounds = picker.getBoundingClientRect();
    const left = bounds.left + (bounds.width - list.offsetWidth) / 2;
    const right = document.documentElement.clientWidth - 12 - list.offsetWidth;
    list.style.marginLeft = Math.max(12 - left, Math.min(0, right - left)) + "px";
  }

  function menu(open: boolean) {
    picker.classList.toggle("open", open);
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      mark(selected);
      positionList();
    } else trigger.removeAttribute("aria-activedescendant");
  }

  function choose(index: number) {
    if (index !== selected) changed = true;
    selected = index;
    trigger.firstElementChild.textContent = options[index].textContent;
    options.forEach((option, i) => option.setAttribute("aria-selected", String(i === index)));
    menu(false);
  }

  trigger.onclick = () => menu(!picker.classList.contains("open"));
  options.forEach((option, i) => {
    option.onpointerenter = () => mark(i);
    option.onclick = () => {
      choose(i);
      trigger.focus({ preventScroll: true });
    };
  });
  trigger.onkeydown = event => {
    const key = event.key;
    const open = picker.classList.contains("open");
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (open) mark(active + (key === "ArrowDown" ? 1 : -1));
      else menu(true);
    } else if (open && (key === "Home" || key === "End")) {
      event.preventDefault();
      mark(key === "Home" ? 0 : -1);
    } else if (open && (key === "Enter" || key === " ")) {
      event.preventDefault();
      choose(active);
    } else if (open && key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      menu(false);
    } else if (open && key === "Tab") menu(false);
  };
  document.addEventListener("pointerdown", event => {
    if (picker.classList.contains("open") && !picker.contains(event.target as Node)) menu(false);
  }, { signal });
  window.addEventListener("resize", positionList, { signal });

  function compose(gmail: boolean) {
    const name = form.querySelector<HTMLInputElement>(".nm").value.trim();
    const message = form.querySelector<HTMLInputElement>(".ms").value.trim();
    const topic = options[selected].textContent;
    const to = ["jacqline", "genesislabs.vc"].join(String.fromCharCode(64));
    let query = "";
    if (name || message || changed) {
      const subject = topic + (name ? ", from " + name : "");
      const body = "hi jacqline,\n\n" + (name ? "i'm " + name + " and i'd" : "i'd") + " love to " + topic + "."
        + (message ? "\n\n" + message : "") + (name ? "\n\n" + name : "");
      query = (gmail ? "&su=" : "?subject=") + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    }
    if (gmail) window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + to + query, "_blank", "noopener");
    else window.location.assign("mailto:" + to + query);
  }

  const status = form.querySelector<HTMLElement>(".alt span");
  const alternate = form.querySelector<HTMLButtonElement>("#gm");
  const arrow = form.querySelector<HTMLButtonElement>(".snd");
  const touch = matchMedia("(hover: none) and (pointer: coarse)");
  let alternateOpensGmail = touch.matches;
  let attempt: AbortController | undefined;

  function resetFeedback() {
    attempt?.abort();
    attempt = undefined;
    alternateOpensGmail = touch.matches;
    status.textContent = touch.matches ? "opens your email app, or" : "opens gmail, or";
    arrow.setAttribute("aria-label", touch.matches ? "open in my email app" : "open in gmail");
    alternate.hidden = false;
    alternate.textContent = touch.matches ? "use gmail" : "use your email app";
  }

  resetFeedback();
  touch.addEventListener("change", resetFeedback, { signal });

  function send(viaGmail: boolean) {
    resetFeedback();
    if (viaGmail) {
      compose(true);
      return;
    }
    const pending = new AbortController();
    attempt = pending;
    window.addEventListener("blur", resetFeedback, { signal: pending.signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) resetFeedback();
    }, { signal: pending.signal });
    const timer = window.setTimeout(() => {
      pending.abort();
      status.textContent = "nothing opened?";
      alternateOpensGmail = true;
      alternate.textContent = "use gmail instead";
      alternate.hidden = false;
    }, 1500);
    pending.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    compose(false);
    if (!pending.signal.aborted) {
      status.textContent = "opening your email app...";
      alternate.hidden = true;
    }
  }

  form.onsubmit = event => {
    event.preventDefault();
    send(!touch.matches);
  };
  alternate.onclick = () => send(alternateOpensGmail);
  signal.addEventListener("abort", () => attempt?.abort(), { once: true });
  return form;
}

export function renderContact(container: HTMLElement) {
  const controller = new AbortController();
  const { signal } = controller;
  const page = element("div", "page contact-page");
  const stage = element("div", "contact-stage");
  const canvas = element("canvas", "contact-doll");
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "slider");
  canvas.setAttribute("aria-valuemin", "-180");
  canvas.setAttribute("aria-valuemax", "180");
  canvas.setAttribute("aria-valuenow", "0");
  const hint = element("button", "contact-turn", "drag to turn me");
  hint.type = "button";
  hint.disabled = true;
  const zoom = button("zoom in", toggleZoom, "contact-zoom");
  const viewControls = element("div", "contact-view-controls");
  viewControls.append(hint, zoom);
  let zoomed = false;
  const speech = element("div", "contact-speech");
  speech.setAttribute("role", "status");
  let doll: ReturnType<typeof startDoll> | undefined;
  let line = 0;
  let timer: number;
  let outfit: Outfit = contact.outfits[0];

  function onPoke() {
    speech.textContent = contact.lines[line++ % contact.lines.length];
    clearTimeout(timer);
    timer = window.setTimeout(() => { speech.textContent = ""; }, 1900);
  }

  const moods = element("div", "contact-moods");
  moods.setAttribute("role", "group");
  moods.setAttribute("aria-label", "outfit");
  const choices = contact.outfits.map(option => button(option.label, () => wear(option)));
  moods.append(element("small", "", contact.mood), ...choices);

  function wear(option: Outfit) {
    outfit = option;
    canvas.setAttribute("aria-label", option.alt + ", use the arrow keys to turn her");
    choices.forEach((choice, index) => choice.setAttribute("aria-pressed", String(option === contact.outfits[index])));
    doll?.wear(option.id).catch(showLoadError);
  }
  wear(outfit);

  function setZoom(enabled: boolean) {
    zoomed = enabled;
    zoom.textContent = enabled ? "zoom out" : "zoom in";
    speech.textContent = "";
    stage.classList.toggle("zoomed", enabled);
    doll?.setZoom(enabled);
  }

  function toggleZoom() {
    setZoom(!zoomed);
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.isComposing && zoomed) setZoom(false);
  }, { signal });

  stage.append(element("div", "contact-glow"), element("div", "contact-shadow"),
    canvas, viewControls, speech);
  const header = element("div", "contact-header");
  header.append(element("div", "page-eyebrow", contact.eyebrow), element("h1", "page-title", contact.title),
    element("p", "page-sub", contact.intro));
  page.append(header, stage, createSentence(signal), moods);
  container.replaceChildren(page);

  function showLoadError() {
    if (!signal.aborted) speech.textContent = "couldn’t load all the views.";
  }

  import("./doll-spin.js").then(({ startDoll }) => {
    if (signal.aborted) return;
    doll = startDoll({
      canvas, stage, hint, onPoke, onToggleZoom: toggleZoom,
      first: outfit.id,
      others: contact.outfits.filter(item => item !== outfit).map(item => item.id),
      frameUrl: (id, k) => `/contact/spin/${id}/${String(k).padStart(2, "0")}.webp`,
    });
    if (zoomed) doll.setZoom(true, true);
    doll.ready.catch(showLoadError);
  }).catch(showLoadError);

  return {
    destroy() {
      controller.abort();
      doll?.destroy();
      clearTimeout(timer);
      page.remove();
    },
  };
}
