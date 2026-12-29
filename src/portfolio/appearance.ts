import "./appearance.css";

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function prepareGrain() {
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

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Preferences still work for this visit when storage is unavailable.
  }
}

export function initAppearance() {
  const mode = document.querySelector<HTMLButtonElement>("#mode")!;
  const falling = document.querySelector<HTMLButtonElement>("#falling")!;
  const sky = document.querySelector<HTMLElement>("#petals")!;
  const root = document.documentElement;

  function updateMode() {
    const dark = root.classList.contains("night");
    mode.title = dark ? "light mode" : "dark mode";
    mode.querySelector("span")!.textContent = mode.title;
    mode.setAttribute("aria-label", "Switch to " + mode.title);
    mode.querySelector("svg")!.innerHTML = dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M18 18l1.4 1.4M5 19l1.4-1.4M18 6l1.4-1.4"/>'
      : '<path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/>';
  }
  updateMode();
  mode.onclick = () => {
    const dark = root.classList.toggle("night");
    save("theme", dark ? "dark" : "light");
    updateMode();
  };

  let enabled = true;
  try {
    enabled = localStorage.getItem("flowers") !== "off";
  } catch {
    // Use the default.
  }

  function updatePetals() {
    falling.disabled = reducedMotion.matches;
    const visible = enabled && !reducedMotion.matches;
    falling.setAttribute("aria-pressed", String(visible));
    sky.replaceChildren();
    if (!visible) return;
    const positions = [[4, 5], [30, 14], [54, 9], [83, 4], [96, 17]];
    positions.forEach(([left, delay], i) => {
      const petal = document.createElement("i");
      petal.className = "petal";
      petal.style.left = left + "%";
      petal.style.animationDuration = 18 + i * 2 + "s";
      petal.style.animationDelay = "-" + delay + "s";
      sky.append(petal);
    });
  }
  updatePetals();
  falling.onclick = () => {
    enabled = !enabled;
    save("flowers", enabled ? "on" : "off");
    updatePetals();
  };
  reducedMotion.addEventListener("change", updatePetals);
}
