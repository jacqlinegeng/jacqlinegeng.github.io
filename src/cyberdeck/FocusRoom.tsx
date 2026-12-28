import { Moon, Pause, Play, RotateCcw } from "lucide-react";
import type { useFocusTimer } from "./hooks";

export default function FocusRoom({ timer }: { timer: ReturnType<typeof useFocusTimer> }) {
  const { seconds, duration, running, toggle, reset } = timer;
  const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
  const label = running ? "pause focus" : seconds === duration || !seconds ? "start focus" : "resume focus";
  return (
    <div className="focus">
      <Moon className="focus-moon" />
      <h2>{seconds ? "a little space to focus" : "you did it ♡"}</h2>
      <p>{seconds ? "one thing at a time. you’ve got this." : "take a stretch. you earned a break."}</p>
      <div role="timer">{time}</div>
      <div className="focus-controls">
        <button onClick={toggle}>{running ? <Pause /> : <Play />} {label}</button>
        <button aria-label="Reset timer" title="reset" onClick={reset}><RotateCcw /></button>
      </div>
    </div>
  );
}
