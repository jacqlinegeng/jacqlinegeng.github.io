import { Check, Download, RotateCcw, Undo2 } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";

const size = 16;
const colors = ["#eab3ce", "#bbaee8", "#93cdb8", "#f4e1ae", ""];
const names = ["pink", "lavender", "mint", "butter", "eraser"];
const blank = Array<string>(size * size).fill("");

function saveDrawing(pixels: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * 32;
  const ctx = canvas.getContext("2d")!;
  pixels.forEach((color, i) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect((i % size) * 32, Math.floor(i / size) * 32, 32, 32);
  });
  const link = document.createElement("a");
  link.href = canvas.toDataURL();
  link.download = "tiny_masterpiece.png";
  link.click();
}

export default function PixelStudio() {
  const [color, setColor] = useState(colors[0]);
  const [pixels, setPixels] = useState(blank);
  const [history, setHistory] = useState<string[][]>([]);
  const [cursor, setCursor] = useState(0);
  const last = useRef<number | null>(null);

  function snapshot() {
    setHistory(previous => [...previous.slice(-49), pixels]);
  }

  function paint(index: number) {
    const from = last.current ?? index;
    const x = from % size, y = Math.floor(from / size);
    const dx = index % size - x, dy = Math.floor(index / size) - y;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    // Interpolate between pointer events to keep fast strokes continuous.
    setPixels(previous => {
      const next = [...previous];
      for (let i = 1; i <= steps; i++) {
        next[Math.round(y + dy * i / steps) * size + Math.round(x + dx * i / steps)] = color;
      }
      return next;
    });
  }

  function draw(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    const grid = event.currentTarget;
    if (event.type === "pointerdown") {
      if (event.button !== 0) return;
      grid.setPointerCapture(event.pointerId);
      snapshot();
    } else if (!grid.hasPointerCapture(event.pointerId)) return;
    const rect = grid.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * size / rect.width);
    const y = Math.floor((event.clientY - rect.top) * size / rect.height);
    if (x < 0 || x >= size || y < 0 || y >= size) {
      last.current = null;
      return;
    }
    const index = y * size + x;
    if (last.current !== index) paint(index);
    setCursor(index);
    last.current = index;
  }

  return (
    <div className="studio">
      <div className="studio-toolbar">
        small pixels, big ideas.
        <button title="undo" aria-label="Undo stroke" disabled={!history.length} onClick={() => {
          setPixels(history[history.length - 1]);
          setHistory(history.slice(0, -1));
        }}><Undo2 /></button>
        <button title="download PNG" aria-label="Download PNG" disabled={!pixels.some(Boolean)} onClick={() => saveDrawing(pixels)}><Download /></button>
        <button title="clear drawing" aria-label="Clear drawing" onClick={() => {
          if (pixels.some(Boolean)) { snapshot(); setPixels(blank); }
        }}><RotateCcw /></button>
      </div>
      <div className="pixel-grid" tabIndex={0} role="group" aria-label="Drawing grid. Move with arrows and paint with space."
        onPointerDown={draw} onPointerMove={draw} onLostPointerCapture={() => { last.current = null; }}
        onKeyDown={e => {
          const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size };
          if (e.key in offsets) {
            e.preventDefault();
            setCursor(Math.max(0, Math.min(blank.length - 1, cursor + offsets[e.key])));
          } else if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            snapshot();
            paint(cursor);
          }
        }}>
        {pixels.map((fill, i) => <span key={i} className={cursor === i ? "cursor" : ""} style={{ backgroundColor: fill }} />)}
      </div>
      <div className="palette">
        {colors.map((fill, i) => <button key={names[i]} aria-pressed={fill === color} aria-label={names[i]}
          title={names[i]} style={{ backgroundColor: fill }} onClick={() => setColor(fill)}>
          {fill === color && <Check />}
        </button>)}
        <span>click to doodle ♡</span>
      </div>
    </div>
  );
}
