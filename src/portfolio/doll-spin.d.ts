import type { contact } from "./content";

type Outfit = (typeof contact.outfits)[number]["id"];

export function startDoll(options: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  hint: HTMLButtonElement;
  frameUrl: (outfit: Outfit, frame: number) => string;
  first?: Outfit;
  others?: Outfit[];
  onPoke: () => void;
  onToggleZoom: () => void;
}): {
  wear(outfit: Outfit): Promise<void>;
  setZoom(enabled: boolean, instant?: boolean): void;
  first: Promise<void>;
  ready: Promise<void>;
  destroy(): void;
};
