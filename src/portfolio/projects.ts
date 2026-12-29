import { prepareGrain, reducedMotion } from "./appearance";
import { pixelPrint } from "./project-art";
import "@fontsource/pixelify-sans/latin-500.css";
import "./projects.css";

interface Project {
  id: string;
  title: string;
  link: string;
  desc: string;
  year: string;
  tech: string[];
}

function cartridge(project: Project) {
  return `<div class="pc-bay">
    <button class="pc-cart" data-id="${project.id}" aria-label="Load ${project.title}" aria-pressed="false">
      <span class="pc-label">
        <img draggable="false" alt="" src="${pixelPrint(project.id)}">
        <strong>${project.title}</strong>
      </span>
    </button>
  </div>`;
}

const welcome = () => `<div class="pc-welcome">
  <div class="pc-friend" aria-hidden="true"><img src="${pixelPrint("pc")}" alt=""></div>
  <h2>jacqline’s project PC</h2>
  <p>Drag a cartridge here or tap one<br>to explore a live project.<span class="pc-caret"></span></p>
</div>`;

export function renderProjects(container: HTMLElement, projects: Project[]) {
  prepareGrain();
  container.innerHTML = `
    <div class="page projects-page">
      <div class="page-eyebrow">things i've built</div>
      <h1 class="page-title">projects</h1>
      <div class="pc-scene">
        <div class="pc-machine">
          <div class="pc-glass">${welcome()}</div>
          <div class="pc-controls" hidden>
            <button type="button" class="pc-home">⌂ Home</button>
            <a target="_blank" rel="noopener">Open in new tab ↗</a>
          </div>
          <div class="pc-slot" aria-hidden="true"></div>
          <button class="pc-eject" aria-label="Eject cartridge" title="Eject cartridge" disabled>⏏</button>
        </div>
        <section class="pc-shelf" aria-label="Project cartridges">
          <div class="pc-rack-title">Cartridges</div>
          <div class="pc-bays">${projects.map(cartridge).join("")}</div>
        </section>
      </div>
      <section class="pc-info" hidden></section>
    </div>`;

  const machine = container.querySelector<HTMLElement>(".pc-machine")!;
  const glass = machine.querySelector<HTMLElement>(".pc-glass")!;
  const slot = machine.querySelector<HTMLElement>(".pc-slot")!;
  const controls = machine.querySelector<HTMLElement>(".pc-controls")!;
  const home = controls.querySelector<HTMLButtonElement>(".pc-home")!;
  const open = controls.querySelector<HTMLAnchorElement>("a")!;
  const eject = machine.querySelector<HTMLButtonElement>(".pc-eject")!;
  const info = container.querySelector<HTMLElement>(".pc-info")!;
  const buttons = [...container.querySelectorAll<HTMLButtonElement>(".pc-cart")];
  const content = container.closest(".content")!;
  let loaded: HTMLButtonElement | undefined;

  function unload() {
    if (!loaded) return;
    loaded.setAttribute("aria-pressed", "false");
    loaded.focus({ preventScroll: true });
    loaded = undefined;
    controls.hidden = true;
    eject.disabled = true;
    delete slot.dataset.id;
    slot.replaceChildren();
    glass.innerHTML = welcome();
    info.hidden = true;
    info.replaceChildren();
  }

  function load(button: HTMLButtonElement, index: number) {
    const project = projects[index];
    loaded?.setAttribute("aria-pressed", "false");
    loaded = button;
    button.setAttribute("aria-pressed", "true");
    eject.disabled = false;
    slot.innerHTML = button.innerHTML;
    slot.dataset.id = project.id;
    controls.hidden = false;
    open.href = project.link;
    showProject(glass, project, unload);
    fitToGlass(glass);
    info.innerHTML = `<div><h2>${project.title}</h2><p>${project.desc}</p>
      <small>${project.year} · ${project.tech.join(" · ")}</small></div>
      <a href="${project.link}" target="_blank" rel="noopener">Open project ↗</a>`;
    info.hidden = false;
    if (glass.getBoundingClientRect().top < content.getBoundingClientRect().top) {
      machine.scrollIntoView({block: "start", behavior: reducedMotion.matches ? "instant" : "smooth"});
    }
  }

  new ResizeObserver(() => fitToGlass(glass)).observe(glass);
  eject.onclick = unload;
  home.onclick = unload;
  buttons.forEach((button, index) => {
    wireCartridge(button, machine, () => load(button, index));
  });
}

/* On phones and tablets the PC screen is only about 200 to 370px wide, so a
   scaled-down desktop page would be unreadable. There the project loads at
   phone width instead and shows its own mobile layout. The breakpoint matches
   the site's mobile layout; desktop keeps the CSS scale. */
const mobileLayout = matchMedia("(max-width: 860px)");
const PHONE_VIEW = 390;

function fitToGlass(glass: HTMLElement) {
  const frame = glass.querySelector<HTMLIFrameElement>(".pc-site");
  if (!frame) return;
  const width = glass.clientWidth;
  if (width && mobileLayout.matches) frame.style.setProperty("--scale", String(width / PHONE_VIEW));
  else frame.style.removeProperty("--scale");
}

function showProject(glass: HTMLElement, project: Project, unload: () => void) {
  const frame = document.createElement("iframe");
  frame.title = project.title;
  frame.src = project.link;
  frame.className = "pc-site";
  const status = document.createElement("span");
  status.className = "pc-loading";
  status.setAttribute("role", "status");
  status.textContent = `Loading ${project.title}…`;

  frame.onload = () => {
    status.remove();
    // Local portfolio links should return to this PC without nesting another portfolio.
    const page = frame.contentDocument;
    if (!page) return;
    page.querySelectorAll<HTMLAnchorElement>('a[href="/#projects"], a[href="/"]').forEach(link => {
      link.onclick = event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        unload();
      };
    });
  };
  glass.replaceChildren(status, frame);
}

function wireCartridge(button: HTMLButtonElement, machine: HTMLElement, insert: () => void) {
  let start: { x: number; y: number } | undefined;
  let dragged = false;
  const overMachine = (event: PointerEvent) => {
    const rect = machine.getBoundingClientRect();
    return event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;
  };

  button.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    start = { x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove = event => {
    if (!start || !button.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) < 5 && !dragged) return;
    dragged = true;
    button.classList.add("dragging");
    button.style.transform = `translate(${dx}px,${dy}px) rotate(-5deg) scale(1.06)`;
    machine.classList.toggle("pc-ready", overMachine(event));
  };
  function reset() {
    start = undefined;
    button.style.transform = "";
    button.classList.remove("dragging");
    machine.classList.remove("pc-ready");
  }
  button.onlostpointercapture = reset;
  button.onpointerup = event => {
    if (!event.isPrimary || !start) return;
    reset();
    if (dragged && overMachine(event)) insert();
  };
  button.onclick = event => {
    if (!dragged || event.detail === 0) insert();
  };
}
