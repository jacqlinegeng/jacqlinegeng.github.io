import { Command, Delete, Moon } from "lucide-react";
import { useEffect, useState } from "react";

const rows = [
  ["Escape", ..."1234567890-", "Backspace"],
  ["Tab", ..."qwertyuiop[]"],
  ["CapsLock", ..."asdfghjkl;", "Enter"],
  ["Shift", ..."zxcvbnm,.", "ArrowUp", "Shift"],
  ["Fn", "Meta", " ", "Moon", "ArrowLeft", "ArrowDown", "ArrowRight"],
];

const keycaps = {
  Escape: "esc", Backspace: <Delete />, Tab: "tab", CapsLock: "caps", Enter: "enter", Shift: "shift",
  ArrowUp: "↑", Fn: "fn", Meta: <Command />, " ": "a little room for big ideas", Moon: <Moon />,
  ArrowLeft: "←", ArrowDown: "↓", ArrowRight: "→",
};

const titles = { Meta: "show commands", Fn: "play / pause music", Moon: "focus room", " ": "space", Tab: "complete command" };

export default function Keyboard({ press, disabled }: { press: (key: string) => void; disabled: boolean }) {
  const [shift, setShift] = useState(false);
  const [caps, setCaps] = useState(false);
  const [held, setHeld] = useState("");

  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (disabled || e.isComposing) return;
      setHeld(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const letter = /^[a-z0-9]$/i.test(e.key) && !(e.target instanceof HTMLInputElement);
      if (e.key === "Escape" || letter || (e.target === document.body && ["Enter", "Backspace"].includes(e.key))) {
        e.preventDefault();
        press(e.key);
      }
    }
    const release = () => setHeld("");
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", release);
    };
  }, [press, disabled]);

  function type(key: string) {
    if (key === "Shift") return setShift(!shift);
    if (key === "CapsLock") return setCaps(!caps);
    const shifted = "1234567890-[];,.".indexOf(key);
    if (shift && shifted !== -1) press("!@#$%^&*()_{}:<>"[shifted]);
    else press(key.length === 1 && shift !== caps ? key.toUpperCase() : key);
    setShift(false);
  }

  return (
    <div className="keyboard" role="group" aria-label="Cyberdeck keyboard">
      {rows.map((row, i) => <div className="key-row" key={i}>
        {row.map((key, j) => {
          const name = titles[key] ?? key;
          const toggled = key === "Shift" ? shift : key === "CapsLock" ? caps : undefined;
          return <button key={j} disabled={disabled} data-key={key} title={name} aria-label={name}
            className={held === key || toggled ? "pressed" : ""} aria-pressed={toggled}
            onMouseDown={event => event.preventDefault()} onClick={() => type(key)}>
            {keycaps[key] ?? key.toUpperCase()}
          </button>;
        })}
      </div>)}
    </div>
  );
}
