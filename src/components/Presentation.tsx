import { createContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Captions, Scan, Volume2, VolumeX } from 'lucide-react';
import { commentary, type Cue } from '../data/commentary';
import type { LessonId } from '../data/courses';
import { ease, phase, type Frame } from './motion';
import './presentation.css';

// Only URLs enter the JS bundle. The browser requests just the open lesson/language.
const tracks = import.meta.glob('../narration/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
type Camera = { x: number; y: number; strength: number };
export const CameraContext = createContext<Camera | null>(null);

function usePreference(key: string) {
  const [on, set] = useState(() => {
    try {
      return localStorage.getItem(key) !== 'off';
    } catch {
      return true;
    }
  });
  function toggle() {
    set(!on);
    try {
      localStorage.setItem(key, on ? 'off' : 'on');
    } catch {
      /* Storage is optional. */
    }
  }
  return [on, toggle] as const;
}

function useReducedMotion() {
  const [reduced, set] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => set(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

// The animation is always the master clock. Never queue speech, wait for a
// network request, or lose the user's place if a browser blocks audio.
function VoiceTrack({
  src,
  time,
  speed,
  playing,
  error,
}: {
  src: string;
  time: number;
  speed: number;
  playing: boolean;
  error: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const lastTime = useRef(time);
  const fail = useRef(error);
  useLayoutEffect(() => {
    const track = audio.current!;
    fail.current = error;
    if (
      track.readyState >= 1 &&
      (Math.abs(track.currentTime - time) > 0.18 || (!playing && lastTime.current !== time))
    ) {
      track.currentTime = time;
    }
    lastTime.current = time;
    if (track.playbackRate !== speed) track.playbackRate = speed;
  });
  useEffect(() => {
    const track = audio.current!;
    let disposed = false;
    function sync() {
      if (!playing || document.hidden) {
        track.pause();
        return;
      }
      track.currentTime = lastTime.current;
      track.play().catch((err) => {
        if (!disposed && err.name !== 'AbortError') fail.current();
      });
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', sync);
      track.pause();
    };
  }, [playing]);
  return <audio ref={audio} preload="metadata" src={src} onError={() => fail.current()} />;
}

interface Props {
  id: LessonId;
  lang: Frame['lang'];
  index: number;
  progress: number;
  playing: boolean;
  speed: number;
  time: number;
  guided: boolean;
}

function Caption({ line, progress }: { line: string; progress: number }) {
  return (
    <div className="lesson-caption" aria-hidden="true">
      <span key={line}>{line}</span>
      <i style={{ transform: 'scaleX(' + progress + ')' }} />
    </div>
  );
}

function focusFrame(cues: Cue[], i: number, progress: number): Camera {
  // Move between two adjacent focal points rather than snapping the lens.
  const current = cues[i],
    last = cues[Math.max(i - 1, 0)];
  const p = ease(phase(progress, 0, 0.35));
  const strength = (i === 0 ? p : 1) * (1 - 0.16 * Math.sin(progress * Math.PI * 2));
  return { x: last.x + (current.x - last.x) * p, y: last.y + (current.y - last.y) * p, strength };
}

export function usePresentation({ id, lang, index, progress, playing, speed, time, guided }: Props) {
  const en = lang === 'en';
  const [sound, toggleSound] = usePreference('pm.guide.sound');
  const [cc, toggleCaptions] = usePreference('pm.guide.captions');
  const [follow, toggleFocus] = usePreference('pm.guide.focus');
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState('');
  const src = tracks['../narration/' + id + '-' + lang + '.mp3'];
  const cues = commentary[id];
  const part = progress < 0.5 ? 0 : 1;
  const i = index * 2 + part;
  const within = progress * 2 - part;
  const unavailable = failed === src;
  const voice = sound && !unavailable;
  const focus = follow && !reduced;
  const warning = en ? 'Audio unavailable. Click to retry.' : '旁白暂不可用，点击重试';
  return {
    camera: guided && focus ? focusFrame(cues, i, within) : null,
    track:
      guided && voice ? (
        <VoiceTrack
          key={src}
          src={src}
          time={time}
          speed={speed}
          playing={playing}
          error={() => setFailed(src)}
        />
      ) : null,
    caption: guided && (cc || unavailable) ? <Caption line={cues[i][lang]} progress={within} /> : null,
    toolbar: guided && (
      <div className="guide-assists" role="group" aria-label={en ? 'Learning aids' : '讲解辅助'}>
        <button
          className="voice-toggle"
          type="button"
          aria-pressed={voice}
          title={
            unavailable
              ? warning
              : en
                ? 'Synthesized narration · plays with animation'
                : '合成旁白 · 随动画播放'
          }
          onClick={() => {
            if (unavailable) setFailed('');
            else toggleSound();
          }}
        >
          {voice ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {unavailable ? (en ? 'Retry audio' : '重试旁白') : en ? 'Voice' : '旁白'}
        </button>
        <button
          type="button"
          className="caption-toggle"
          aria-pressed={cc || unavailable}
          disabled={unavailable}
          onClick={toggleCaptions}
        >
          <Captions size={16} />
          {en ? 'CC' : '字幕'}
        </button>
        <button
          type="button"
          className="camera-toggle"
          aria-pressed={focus}
          disabled={reduced}
          onClick={toggleFocus}
          title={
            reduced
              ? en
                ? 'Reduced motion enabled'
                : '已遵循系统减少动态效果设置'
              : en
                ? 'Follow the explanation'
                : '镜头跟随讲解'
          }
        >
          <Scan size={15} />
          {en ? 'Focus' : '聚焦'}
        </button>
      </div>
    ),
  };
}
