import { contact } from "./content";
import { reducedMotion } from "./appearance";
import type { startDoll } from "./doll-spin.js";
import "./contact.css";

type Topic = (typeof contact.topics)[number];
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

function createMailDialog(page: HTMLElement, getAddress: () => string) {
  const dialog = element("dialog", "contact-dialog");
  const card = element("div", "contact-dialog-card");
  const title = element("h2", "", contact.mailTitle);
  const hint = element("p", "", contact.mailHint);
  title.id = "contact-mail-title";
  hint.id = "contact-mail-hint";
  dialog.setAttribute("aria-labelledby", title.id);
  dialog.setAttribute("aria-describedby", hint.id);
  let opener: HTMLButtonElement;
  let subject = "", message = "";

  function compose(gmail: boolean) {
    // The destination exists only for this handoff, never in the document.
    const to = encodeURIComponent(getAddress());
    const heading = encodeURIComponent(subject);
    const body = encodeURIComponent(message);
    dialog.close();
    if (gmail) {
      window.open("https://mail.google.com/mail/?view=cm&fs=1&to=" + to + "&su=" + heading + "&body=" + body,
        "_blank", "noopener,noreferrer");
    } else {
      window.location.assign("mailto:" + to.replace("%40", "@") + "?subject=" + heading + "&body=" + body);
    }
  }

  card.append(title, hint);
  for (const label of ["gmail", "my email app"]) {
    const choice = button(label, () => compose(label === "gmail"), "contact-mail-choice");
    const arrow = element("span", "", "↗");
    arrow.setAttribute("aria-hidden", "true");
    choice.append(arrow);
    card.append(choice);
  }
  card.append(button("not yet", () => dialog.close(), "contact-mail-cancel"));
  dialog.append(card);
  page.append(dialog);
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.onclose = () => {
    subject = message = "";
    opener.focus({ preventScroll: true });
  };

  return function open(trigger: HTMLButtonElement, title = "hi from your website", text = "") {
    opener = trigger;
    subject = title;
    message = text;
    dialog.showModal();
  };
}

function showConversation(panel: HTMLElement, topic: Topic, openMail: ReturnType<typeof createMailDialog>,
  close: () => void, poke: () => void) {
  const questions = [...topic.questions, contact.lastQuestion];
  const answers: string[] = [];
  let step = 0;
  let idea = 0;
  const progress = element("div", "contact-progress");
  const prompt = element("label", "contact-prompt");
  prompt.htmlFor = "contact-answer";
  prompt.setAttribute("aria-live", "polite");
  const controls = element("div");
  const back = () => {
    step--;
    ask();
  };

  function focus(field: HTMLElement) {
    field.focus({ preventScroll: true });
    panel.scrollIntoView({ block: "nearest" });
  }

  function ask() {
    const last = step === questions.length - 1;
    const required = step === 0 || last;
    if (!panel.contains(prompt)) panel.replaceChildren(progress, prompt, controls);
    progress.replaceChildren(element("span", "", topic.label), element("span", "", (step + 1) + " of " + questions.length));
    prompt.textContent = questions[step];
    const field = last ? element("input") : element("textarea");
    if (field instanceof HTMLTextAreaElement) field.rows = 3;
    else field.autocomplete = "name";
    field.id = prompt.htmlFor;
    field.required = required;
    field.value = answers[step] ?? "";
    const error = element("div", "contact-error");
    error.setAttribute("role", "alert");
    error.id = "contact-error";
    field.setAttribute("aria-describedby", error.id);
    function clearError() {
      error.textContent = "";
      field.removeAttribute("aria-invalid");
    }
    field.oninput = clearError;

    function advance(value: string) {
      if (required && !value) {
        error.textContent = last ? contact.missingName : contact.missingAnswer;
        field.setAttribute("aria-invalid", "true");
        field.focus();
        return;
      }
      answers[step] = value;
      step++;
      if (last) preview();
      else ask();
      poke();
    }

    const next = () => advance(field.value.trim());
    field.onkeydown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        next();
      }
    };
    const actions = element("div", "contact-actions");
    actions.append(button("next", next));
    if (!required) actions.append(button("skip", () => advance(""), "quiet"));
    const ideas = topic.ideas;
    if (ideas && step === 0) {
      actions.append(button("give me an idea", () => {
        field.value = ideas[idea++ % ideas.length];
        clearError();
        field.focus();
      }, "quiet"));
    }
    if (step) actions.append(button("back", () => { answers[step] = field.value; back(); }, "quiet"));
    actions.append(button("close", close, "quiet"));
    controls.replaceChildren(field, error, actions);
    focus(field);
  }

  function preview() {
    const subject = element("input");
    const message = element("textarea");
    subject.setAttribute("aria-label", "subject");
    message.setAttribute("aria-label", "message");
    message.rows = 8;
    subject.value = answers[0].split(/\r?\n/)[0];
    message.value = answers.filter(Boolean).join("\n\n");

    const send = button("send it", () => openMail(send, subject.value, message.value));
    const copy = button("copy", async () => {
      try {
        await navigator.clipboard.writeText(message.value);
        copy.textContent = "copied";
      } catch {
        if (!message.isConnected) return;
        message.focus();
        message.select();
        copy.textContent = "press copy on your keyboard";
      }
    });
    copy.setAttribute("aria-live", "polite");

    subject.oninput = message.oninput = () => { copy.textContent = "copy"; };

    const actions = element("div", "contact-actions");
    actions.append(send, copy, button("start over", close, "quiet"));
    panel.replaceChildren(element("div", "contact-prompt", contact.preview), subject, message, actions,
      element("p", "contact-notice", contact.notice));
    focus(subject);
  }

  ask();
}

function floatBubbles(container: HTMLElement, signal: AbortSignal) {
  const paths = Array.from(container.querySelectorAll("button"), (button, index) => ({
    button, glass: button.querySelector("span")!, phase: index * 9.7, speed: 1,
  }));
  let frame = 0, last = 0;
  let visible = false;

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    const travel = window.innerWidth <= 900 ? 0.22 : 1;
    last = now;
    paths.forEach((path, i) => {
      // Ease each clock to a stop without resetting its position on the path.
      const resting = path.button.matches(":hover, :focus-visible");
      path.speed += ((resting ? 0 : 1) - path.speed) * dt * 6;
      if (container.inert) return;
      if (path.speed > 0.02) path.phase += dt * path.speed;
      const t = path.phase;
      const x = 15 * Math.sin(t * .43 + i) + 6 * Math.sin(t * .91 + i * 2);
      const y = 17 * Math.cos(t * .37 + i * 1.7) + 6 * Math.sin(t * .83 + i);
      path.glass.style.translate = (x * travel).toFixed(2) + "px " + (y * travel).toFixed(2) + "px";
      path.glass.style.rotate = (Math.sin(t * .5 + i) * 2.2 * travel).toFixed(2) + "deg";
    });
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      paths.forEach(({ glass }) => {
        glass.style.removeProperty("translate");
        glass.style.removeProperty("rotate");
      });
    } else if (visible && !document.hidden && !signal.aborted) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(container);
  document.addEventListener("visibilitychange", sync, { signal });
  reducedMotion.addEventListener("change", sync, { signal });
  signal.addEventListener("abort", () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  }, { once: true });
}

function burst(bubble: HTMLButtonElement) {
  const spray = element("i", "contact-spray");
  spray.setAttribute("aria-hidden", "true");
  spray.style.translate = bubble.querySelector("span")!.style.translate;
  const rx = bubble.offsetWidth * .45;
  const ry = bubble.offsetHeight * .45;
  for (let i = 0; i < 16; i++) {
    const drop = element("i");
    const angle = i * Math.PI / 8 + (i % 3) * .12;
    const distance = 26 + i * 13 % 34;
    drop.style.setProperty("--x", Math.cos(angle) * (rx + distance) + "px");
    drop.style.setProperty("--y", Math.sin(angle) * (ry + distance) + "px");
    drop.style.width = 5 + i * 7 % 9 + "px";
    spray.append(drop);
  }
  bubble.append(spray);
  bubble.classList.add("pop");
  return spray;
}

export function renderContact(container: HTMLElement, getAddress: () => string) {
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
  const speech = element("div", "contact-speech");
  speech.setAttribute("role", "status");
  let doll: ReturnType<typeof startDoll> | undefined;
  let line = 0;
  let timer: number;
  let outfit: Outfit = contact.outfits[0];

  function onPoke() {
    if (!panel.hidden) return;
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

  const panel = element("section", "contact-chat");
  panel.hidden = true;
  const openMail = createMailDialog(page, getAddress);
  const bubbles = element("div", "contact-bubbles");
  let launcher: HTMLButtonElement;
  let popTimer: number;

  function close() {
    panel.hidden = true;
    panel.replaceChildren();
    stage.classList.remove("talking");
    bubbles.hidden = false;
    bubbles.inert = false;
    bubbles.classList.add("returning");
    launcher.focus();
  }

  for (const topic of contact.topics) {
    const bubble = button("", () => {
      if (bubbles.inert) return;
      launcher = bubble;
      speech.textContent = "";
      bubbles.inert = true;
      bubbles.classList.remove("returning");
      function openChat() {
        bubbles.hidden = true;
        bubble.classList.remove("pop");
        stage.classList.add("talking");
        panel.hidden = false;
        showConversation(panel, topic, openMail, close, () => doll?.poke());
      }
      if (reducedMotion.matches) return openChat();
      const spray = burst(bubble);
      popTimer = window.setTimeout(() => {
        spray.remove();
        openChat();
      }, 430);
    }, "contact-bubble");
    bubble.append(element("span", "", topic.label));
    bubbles.append(bubble);
  }
  floatBubbles(bubbles, signal);
  page.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.isComposing && !panel.hidden && !page.querySelector("dialog[open]")) close();
  }, { signal });

  const footer = element("footer", "contact-footer");
  const skip = button("just email me", () => openMail(skip));
  footer.append(element("span", "", contact.footer), skip);
  stage.append(element("div", "contact-glow"), element("div", "contact-shadow"),
    canvas, hint, bubbles, speech, panel, moods);
  page.append(element("div", "page-eyebrow", contact.eyebrow), element("h1", "page-title", contact.title),
    element("p", "page-sub", contact.intro), stage, footer);
  container.replaceChildren(page);

  function showLoadError() {
    if (!signal.aborted) speech.textContent = "couldn’t load all the views. you can still pick a bubble.";
  }

  import("./doll-spin.js").then(({ startDoll }) => {
    if (signal.aborted) return;
    function start() {
      doll?.destroy();
      doll = startDoll({
        canvas, stage, hint, onPoke,
        first: outfit.id,
        others: contact.outfits.filter(item => item !== outfit).map(item => item.id),
        frameUrl: (id, k) => `/contact/spin/${id}/${String(k).padStart(2, "0")}.webp`,
      });
      doll.ready.catch(showLoadError);
    }
    start();
    // The spinner reads the motion preference when it starts.
    reducedMotion.addEventListener("change", start, { signal });
  }).catch(showLoadError);

  return {
    destroy() {
      controller.abort();
      doll?.destroy();
      clearTimeout(timer);
      clearTimeout(popTimer);
      page.remove();
    },
  };
}
