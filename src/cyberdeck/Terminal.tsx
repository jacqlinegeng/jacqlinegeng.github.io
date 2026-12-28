import { ArrowUpRight } from "lucide-react";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";

const prompts = {
  about: "i’m jacqline geng. i build things at the intersection of finance, tech, and creativity. this is my little digital playground ♡",
  hello: "hi, friend! glad you stopped by. ( ˶ˆᗜˆ˵ )",
  cat: " /\\_/\\\n( -.- )  z z z\n / >♡",
  help: "about · hello · cat · time · clear · welcome\nfocus → focus room   |   pixel → pixel studio   |   music → play / pause\n↑ ↓ browse commands · esc return to terminal",
  welcome: "welcome home ♡",
  focus: "opening the focus room…",
  pixel: "opening pixel studio…",
  music: "toggling moonlight garden ♫",
  time: "",
  clear: "",
};

function Prompt() {
  return <span className="prompt"><span>jacqline@cyberdeck</span> ~ % </span>;
}

interface Props {
  open: (app: "focus" | "pixel") => void;
  music: () => void;
}
export interface TerminalHandle { press: (key: string) => void }

export default forwardRef<TerminalHandle, Props>(function Terminal({ open, music }, ref) {
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ command: string; reply: string }[]>([]);
  const [welcome, setWelcome] = useState(true);
  const history = useRef<string[]>([]);
  const position = useRef(0);

  function scrollDown() {
    requestAnimationFrame(() => {
      if (log.current) log.current.scrollTop = log.current.scrollHeight;
    });
  }

  function run(value: string) {
    const command = value.trim().toLowerCase().replace(/^\.\//, "");
    if (!command) return;
    input.current.value = "";
    history.current = [...history.current.slice(-49), command];
    position.current = history.current.length;
    if (command === "clear" || command === "welcome") {
      setLines([]);
      setWelcome(command === "welcome");
    } else {
      const reply = command === "time" ? new Date().toLocaleTimeString()
        : Object.keys(prompts).includes(command) ? prompts[command] : "hmm, i don’t know that one. try help ♡";
      setLines(previous => [...previous.slice(-49), { command, reply }]);
      if (command === "focus" || command === "pixel") open(command);
      if (command === "music") music();
    }
    scrollDown();
  }

  function press(key: string) {
    const el = input.current;
    if (!el) return;
    const start = el.selectionStart ?? 0, end = el.selectionEnd ?? 0;
    switch (key) {
      case "Enter": run(el.value); break;
      case "Escape": el.value = ""; break;
      case "ArrowUp":
      case "ArrowDown":
        position.current = Math.max(0, Math.min(history.current.length, position.current + (key === "ArrowUp" ? -1 : 1)));
        el.value = history.current[position.current] ?? "";
        break;
      case "ArrowLeft":
      case "ArrowRight": {
        const index = key === "ArrowLeft" ? Math.max(0, start - 1) : end + 1;
        el.setSelectionRange(index, index);
        break;
      }
      case "Backspace": el.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end"); break;
      case "Tab": el.value = Object.keys(prompts).find(c => c.startsWith(el.value)) ?? el.value; break;
      default:
        if (key.length === 1 && el.value.length < el.maxLength) el.setRangeText(key, start, end, "end");
    }
    if (window.matchMedia("(pointer: fine)").matches) el.focus({ preventScroll: true });
    scrollDown();
  }
  useImperativeHandle(ref, () => ({ press }));

  return (
    <div className="terminal" ref={log}>
      {welcome && <>
        <p>a new session. a fresh little start.</p>
        <p className="command"><Prompt />./welcome</p>
        <div className="welcome">
          <pre aria-hidden="true">{' /_/\\\n( o.o )\n > ^ <'}</pre>
          <div><h2>hello, world <span>♡</span></h2>
            <p>welcome to my little corner of the internet. <br />stay curious. make something. have fun.</p>
          </div>
        </div>
        <p>not sure where to start? type <button className="hint" onClick={() => run("help")}>help</button></p>
      </>}
      <div role="log">
        {lines.map(({command, reply}, i) => <div key={i}>
          <p className="command"><Prompt />{command}</p>
          <p className="reply">{reply}</p>
        </div>)}
      </div>
      <form className="command" onSubmit={event => { event.preventDefault(); run(input.current.value); }}>
        <label htmlFor="command"><Prompt /></label>
        <input id="command" ref={input} placeholder="type a command…" aria-label="Terminal command"
          autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck="false" maxLength={120}
          onKeyDown={event => {
            if (["ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              press(event.key);
            }
          }} />
      </form>
      <div className="shortcuts">
        {["about", "hello", "cat"].map(name =>
          <button key={name} onClick={() => run(name)}>{name} <ArrowUpRight /></button>)}
      </div>
    </div>
  );
});
