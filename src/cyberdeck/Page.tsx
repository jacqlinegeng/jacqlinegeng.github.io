import { useRef, useState, type PointerEvent } from "react";
import { usePlayer, useFocusTimer } from "./hooks";
import {
  ArrowLeft, ArrowUpRight, BatteryFull, ChevronRight, Grid2X2, Heart, Maximize2,
  Minimize2, Moon, Power, Sparkles, Terminal as TerminalIcon, Wifi,
} from "lucide-react";
import Terminal, { type TerminalHandle } from "./Terminal";
import FocusRoom from "./FocusRoom";
import PixelStudio from "./PixelStudio";
import Keyboard from "./Keyboard";
import { Music, Volume } from "./Music";

const apps = {
  terminal: { label: "terminal", file: "hello_world.sh", Icon: TerminalIcon },
  focus: { label: "focus room", file: "a_little_focus.app", Icon: Moon },
  pixel: { label: "pixel studio", file: "tiny_masterpiece.png", Icon: Grid2X2 },
};
type App = keyof typeof apps;

function moveReflection(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  const glass = event.currentTarget;
  const bounds = glass.getBoundingClientRect();
  glass.style.setProperty("--light-x", (event.clientX - bounds.left) + "px");
  glass.style.setProperty("--light-y", (event.clientY - bounds.top) + "px");
}

function Cyberdeck() {
  const [app, setApp] = useState<App>("terminal");
  const [online, setOnline] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const terminal = useRef<TerminalHandle>(null);
  const timer = useFocusTimer();
  const player = usePlayer();

  function power() {
    if (online) {
      player.audio.current.pause();
      if (timer.running) timer.toggle();
      setExpanded(false);
    }
    setOnline(!online);
  }

  function keyPress(key: string) {
    if (key === "Fn") return player.toggle();
    if (key === "Moon") return setApp("focus");
    if (key === "Escape") {
      if (expanded) return setExpanded(false);
      if (app !== "terminal") return setApp("terminal");
    }
    if (app === "focus" && (key === " " || key === "Enter")) return timer.toggle();
    if (app !== "terminal") setApp("terminal");
    if (key === "Meta") {
      for (const letter of ["Escape", ..."help", "Enter"]) terminal.current.press(letter);
    } else terminal.current.press(key);
  }

  return (
    <section className={'device' + (online ? '' : ' offline')} aria-label="JG-01 Personal cyberdeck">
      <i className="screw" /><i className="screw" /><i className="screw" /><i className="screw" />
      <div className="hardware-bar">
        <span className="serial">JG–01 <b>/</b> personal cyberdeck</span>
        <span className="status"><i className="led" />system {online ? "online" : "offline"}</span>
        <button className="power" aria-label={online ? "Power off" : "Power on"} onClick={power}><Power /></button>
      </div>

      <div className="bezel">
        <div className={'display' + (expanded ? ' expanded' : '')} onPointerMove={moveReflection}>
          {!online && <button className="wake" onClick={power}><Power />press to wake</button>}
          <div className="system-bar">
            <span>✳</span> jacqlineOS <small>v.1.0</small>
            <Wifi /><BatteryFull /> <small>100%</small><Heart />
          </div>
          <div className="desktop">
            <nav aria-label="Your space">
              <h2>your space</h2>
              {(Object.keys(apps) as App[]).map(id => {
                const { Icon, label } = apps[id];
                return <button key={id} aria-pressed={app === id} onClick={() => setApp(id)}>
                  <Icon /> {label} {app === id && <ChevronRight />}
                </button>;
              })}
              <p><Heart />made of pixels<br />and possibilities.</p>
              <small><i className="led" />all systems cozy</small>
            </nav>
            <div className="workspace">
              <div className="app-window">
                <div className="titlebar">
                  <span className="dots"><i /><i /><i /></span>
                  {apps[app].file}
                  <button aria-label={expanded ? "Restore window" : "Expand window"} onClick={() => setExpanded(!expanded)}>
                    {expanded ? <Minimize2 /> : <Maximize2 />}
                  </button>
                </div>
                <div hidden={app !== "terminal"}><Terminal ref={terminal} open={setApp} music={player.toggle} /></div>
                <div hidden={app !== "focus"}><FocusRoom timer={timer} /></div>
                <div hidden={app !== "pixel"}><PixelStudio /></div>
              </div>
              <Music player={player} />
            </div>
          </div>
          <div className="system-foot"><i className="led" />connected to your imagination
            <span aria-live="polite">{!timer.seconds ? "♡ focus complete" : timer.running ? "☾ focus in progress" : "✦ stay a little while"}</span>
          </div>
        </div>
      </div>

      <div className="grooves">designed for daydreaming</div>
      <div className="lower">
        <Keyboard press={keyPress} disabled={!online} />
        <div className="speaker">
          <div className="holes" aria-hidden="true" />
          <Volume audio={player.audio} />
          <div className="note">a soft place<br />to <em>land</em><Heart /></div>
        </div>
      </div>
      <div className="etching"><span>✳ a jacqline original</span><span>human-centered. pixel-powered.</span><span>s/n 0001 ♡</span></div>
    </section>
  );
}

export default function Page() {
  return <>
    <header>
      <a className="logo" href="/">jacqline <span>✳</span></a>
      <a href="/#projects"><ArrowLeft /> back to portfolio <ArrowUpRight /></a>
    </header>
    <main>
      <div className="intro">
        <div className="eyebrow">project 001 — interactive exploration</div>
        <h1>my little <em>cyberdeck</em><Sparkles /></h1>
        <p>a tiny digital world. a few cozy tools. a little bit of me.</p>
      </div>
      <div className="stage">
        <svg className="star-left" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 2Q23 17 38 20Q23 23 20 38Q17 23 2 20Q17 17 20 2Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <span className="star-right" aria-hidden="true">✦</span>
        <Cyberdeck />
        <div className="caption">
          <span>not just a project. a playground.</span>
          <span>go on, press a key <ArrowUpRight /></span>
        </div>
      </div>
    </main>
    <footer>thoughtfully tinkered with, by jacqline.<span>tiny things. big feelings. <Heart /></span></footer>
  </>;
}
