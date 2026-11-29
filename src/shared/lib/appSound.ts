// One bounded pool for the entire app, including buttons inside portals.
// Reuse voices instead of allocating a Howler instance for every mounted hook.
type SoundKind = 'click' | 'success' | 'delete';
const voices: Partial<
  Record<SoundKind, { audio: HTMLAudioElement[]; next: number }>
> = {};
export function playAppSound(kind: SoundKind) {
  if (typeof Audio === 'undefined') return;
  const pool = (voices[kind] ??= {
    audio: Array.from({ length: 3 }, () => {
      const audio = new Audio(
        kind === 'success' ? '/sounds/success.mp3' : '/sounds/click.mp3',
      );
      audio.preload = 'auto';
      audio.volume = kind === 'click' ? 0.1 : 0.2;
      audio.playbackRate = kind === 'delete' ? 0.3 : 1;
      return audio;
    }),
    next: 0,
  });
  const audio = pool.audio[pool.next];
  pool.next = (pool.next + 1) % pool.audio.length;
  try {
    audio.pause();
    audio.currentTime = 0;
    // A rejected autoplay attempt must not poison subsequent user gestures.
    void Promise.resolve(audio.play()).catch(() => {});
  } catch {
    // Sound is optional: a media failure must never cancel the button action.
  }
}
