import { useEffect, useRef, useState } from "react";

const duration = 25 * 60;

export function useFocusTimer() {
  const [seconds, setSeconds] = useState(duration);
  const [deadline, setDeadline] = useState<number | null>(null);

  useEffect(() => {
    if (!deadline) return;
    // Calculate from the clock so the timer survives background tab throttling.
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setDeadline(null);
    };
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline]);

  function toggle() {
    if (deadline) {
      setDeadline(null);
    } else {
      const remaining = seconds || duration;
      setSeconds(remaining);
      setDeadline(Date.now() + remaining * 1000);
    }
  }

  function reset() {
    setDeadline(null);
    setSeconds(duration);
  }

  return { seconds, duration, running: !!deadline, toggle, reset };
}

export function usePlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  function toggle() {
    const player = audio.current;
    if (player.paused) {
      setFailed(false);
      player.play().catch(error => {
        if (error.name !== "AbortError") setFailed(true);
      });
    } else player.pause();
  }

  return { audio, toggle, playing, failed, setPlaying, setFailed };
}
