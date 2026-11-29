type SoundKind = 'click' | 'success' | 'delete';
let context: AudioContext | undefined;
const buffers = new Map<string, Promise<AudioBuffer>>();
const sources = new Set<AudioBufferSourceNode>();

export function playAppSound(kind: SoundKind) {
  try {
    if (typeof AudioContext === 'undefined') return;
    if (!context || context.state === 'closed') {
      context = new AudioContext();
      buffers.clear();
    }
    const activeContext = context;
    const resumed =
      activeContext.state === 'running'
        ? Promise.resolve()
        : activeContext.resume();
    const path =
      kind === 'success' ? '/sounds/success.mp3' : '/sounds/click.mp3';
    let buffer = buffers.get(path);
    if (!buffer) {
      buffer = fetch(path)
        .then(async (response) => {
          if (!response.ok) throw new Error('Sound unavailable');
          return activeContext.decodeAudioData(await response.arrayBuffer());
        })
        .catch((error: unknown) => {
          buffers.delete(path);
          throw error;
        });
      buffers.set(path, buffer);
    }
    void Promise.all([resumed, buffer])
      .then(([, decoded]) => {
        if (activeContext.state !== 'running' || activeContext !== context)
          return;
        if (sources.size >= 8) {
          const oldest = sources.values().next().value;
          if (oldest) {
            sources.delete(oldest);
            oldest.stop();
          }
        }
        const source = activeContext.createBufferSource();
        const gain = activeContext.createGain();
        source.buffer = decoded;
        source.playbackRate.value = kind === 'delete' ? 0.3 : 1;
        gain.gain.value = kind === 'click' ? 0.1 : 0.2;
        source.connect(gain);
        gain.connect(activeContext.destination);
        source.onended = () => {
          sources.delete(source);
          source.disconnect();
          gain.disconnect();
        };
        sources.add(source);
        source.start();
      })
      .catch(() => {});
  } catch {}
}
