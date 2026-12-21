/** Unit-length chapters. The same playhead drives drawing, narration and seeking. */
export interface Frame {
  lang: 'zh' | 'en';
  step: number;
  progress: number;
}
export const phase = (t: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (t - start) / (end - start)));

export const ease = (x: number) => x * x * (3 - 2 * x);
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;

/** Decode three tokens, slowing down the first pass to explain each operation. */
export const tokenRounds = 3;
export function makeTimeline(chapters: number, generation: boolean) {
  const count = chapters * (generation ? tokenRounds : 1);
  const boundaries = [0];
  for (let i = 0; i < count; i++) {
    const seconds = generation && i >= chapters ? 4.5 : 9;
    boundaries.push(Math.round((boundaries[i] + seconds) * 10) / 10);
  }
  const duration = boundaries[count];
  const read = (seconds: number) => {
    const end = boundaries.findIndex((x) => x > seconds);
    const index = end < 0 ? count - 1 : Math.max(0, end - 1);
    return {
      index,
      round: Math.floor(index / chapters),
      step: index % chapters,
      progress: phase(seconds, boundaries[index], boundaries[index + 1]),
    };
  };
  return { duration, count, boundaries, read };
}

export function formatTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

// A short replay ends on the last visible frame, not on the first
// frame of the next operation. Match the scrubber's 10 ms resolution.
export function replayRange(boundaries: number[], index: number, from: number, to: number) {
  const start = boundaries[index];
  const span = boundaries[index + 1] - start;
  const timestamp = (part: number) => Math.ceil((start + span * part) * 100 - 1e-7) / 100;
  const endOfLesson = to === 1 && index === boundaries.length - 2;
  return { start: timestamp(from), stop: timestamp(to) - (endOfLesson ? 0 : 0.01) };
}

// Stop on the last frame of the chapter. A second press there must advance
// rather than getting stuck replaying its last 10 ms.
export function chapterPlay(clock: ReturnType<typeof makeTimeline>, seconds: number) {
  const start = seconds >= clock.duration ? 0 : seconds;
  const { index } = clock.read(start);
  const range = replayRange(clock.boundaries, index, 0, 1);
  return start < range.stop
    ? { start, stop: range.stop }
    : replayRange(clock.boundaries, index + 1, 0, 1);
}
