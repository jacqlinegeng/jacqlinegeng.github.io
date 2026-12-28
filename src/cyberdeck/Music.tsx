import { ChevronRight, Moon, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";

import type { usePlayer } from "./hooks";

const track = new URL("./moonlight-garden.mp3", import.meta.url).href;

function timestamp(n: number) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}

export function Music({ player }: { player: ReturnType<typeof usePlayer> }) {
  const { toggle, playing, failed, audio } = player;
  const [details, setDetails] = useState(false);
  const [time, setTime] = useState(0);
  const [face, setFace] = useState(0);
  const faces = [
    ["( ˶ᵔ ᵕ ᵔ˶ )", "happy to see you ♡"],
    ["( ᴗ͈ˬᴗ͈ )", "take it easy ♡"],
    ["( •̀ᴗ•́ )و", "you got this!"],
    ["(=^･ω･^=)", "meow ♡"],
  ];
  const [length, setLength] = useState(0);
  return (
    <div className="music">
      <div className={'player' + (playing ? ' playing' : '')}>
        <button className="album" aria-label="Show track progress" aria-expanded={details}
          onClick={() => {
            setTime(audio.current.currentTime);
            setDetails(!details);
          }}>
          <span className="cover"><Moon /><b>✦</b></span>
          <span className="track">
            <small>a little background magic</small>
            <span>moonlight garden <ChevronRight /></span>
            {!details && <small role="status">{failed ? "couldn’t play · try again" : "ambient · synthesized with love"}</small>}
          </span>
        </button>
        {details && <div className="timeline">
          {timestamp(time)}
          <input type="range" aria-label="Track position" max={length} step={0.1} value={time}
            disabled={!length} onChange={e => { audio.current.currentTime = +e.target.value; setTime(+e.target.value); }} />
          {timestamp(length)}
        </div>}
        <button className="play" aria-label={(playing ? "Pause" : "Play") + " moonlight garden"} onClick={toggle}>
          {playing ? <Pause /> : <Play />}
        </button>
        <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      </div>
      <button className="face" onClick={() => setFace((face + 1) % faces.length)}>
        <span>{faces[face][0]}</span>{faces[face][1]}
      </button>
      <audio ref={audio} src={track} preload={details ? "metadata" : "none"} loop
        onLoadedMetadata={e => setLength(e.currentTarget.duration)}
        onPlaying={() => player.setPlaying(true)} onPause={() => player.setPlaying(false)}
        onTimeUpdate={e => { if (details) setTime(e.currentTarget.currentTime); }}
        onError={() => { player.setFailed(true); player.setPlaying(false); }} />
    </div>
  );
}

export function Volume({ audio }: { audio: RefObject<HTMLAudioElement> }) {
  const [level, setLevel] = useState(0.72);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    audio.current.volume = level;
    audio.current.muted = muted || !level;
  }, [audio, level, muted]);

  return (
    <div className="volume">
      <button aria-label={muted || !level ? "Unmute" : "Mute"} onClick={() => {
        if (!level) setLevel(0.72);
        setMuted(!muted && level > 0);
      }}>{muted || !level ? <VolumeX /> : <Volume2 />}</button>
      <input type="range" aria-label="Music volume" min="0" max="1" step="0.01" value={muted ? 0 : level}
        style={{ backgroundSize: (muted ? 0 : level * 100) + "% 100%" }}
        onChange={e => { setLevel(+e.target.value); setMuted(false); }} />
    </div>
  );
}
