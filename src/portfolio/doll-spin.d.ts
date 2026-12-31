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
}): {
  wear(outfit: Outfit): Promise<void>;
  poke(): void;
  first: Promise<void>;
  ready: Promise<void>;
  destroy(): void;
};
