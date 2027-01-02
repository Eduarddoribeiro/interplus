import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

import { clockLabel } from "../../../helpers/conversations";

const SPEEDS = [1, 1.5, 2];

export default function AudioPlayer({ url, seconds }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(seconds || 0);
  const [speed, setSpeed] = useState(1);
  const [broken, setBroken] = useState(false);

  function toggle() {
    const node = audio.current;
    if (!node.paused) return node.pause();

    // Um áudio por vez, como no WhatsApp
    document.querySelectorAll("audio").forEach((other) => other !== node && other.pause());
    node.playbackRate = speed;
    node.play().catch(() => setBroken(true));
  }

  function changeSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    audio.current.playbackRate = next;
  }

  if (broken) return <span className="block py-1 text-sm text-alert-text">Este navegador não toca o áudio. Abra no celular.</span>;

  return (
    <span className="flex w-64 max-w-full items-center gap-2 py-1">
      <audio
        ref={audio}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setTime(0)}
        onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
        // Áudio do WhatsApp às vezes não diz a duração no arquivo
        onLoadedMetadata={({ currentTarget }) => Number.isFinite(currentTarget.duration) && setLength(currentTarget.duration)}
        onError={() => setBroken(true)}
      />
      <button type="button" onClick={toggle} aria-label={playing ? "Pausar áudio" : "Ouvir áudio"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ok text-white touch:h-11 touch:w-11">
        {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
      </button>
      <span className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={length || 1}
          step="0.1"
          value={Math.min(time, length || 1)}
          onChange={({ target }) => {
            audio.current.currentTime = Number(target.value);
            setTime(Number(target.value));
          }}
          aria-label="Posição do áudio"
          className="block h-5 w-full accent-ok"
        />
        <span className="block text-xs tabular-nums text-muted">{clockLabel(time || length)}</span>
      </span>
      <button type="button" onClick={changeSpeed} aria-label={`Velocidade ${String(speed).replace(".", ",")}`} className="h-9 w-11 shrink-0 rounded-full bg-black/5 text-xs font-semibold tabular-nums touch:h-11">
        {String(speed).replace(".", ",")}×
      </button>
    </span>
  );
}
