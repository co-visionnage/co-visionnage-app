import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

function installAudio(state = 'running') {
  const nodes: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }[] = [];
  const resume = vi.fn().mockResolvedValue(undefined);
  const decode = vi.fn().mockResolvedValue({});
  const constructor = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(4),
    }),
  );
  vi.stubGlobal(
    'AudioContext',
    class {
      state = state;
      destination = {};
      resume = resume;
      decodeAudioData = decode;
      constructor() {
        constructor();
      }
      createBufferSource() {
        const node = {
          start: vi.fn(),
          stop: vi.fn(),
          connect: vi.fn(),
          disconnect: vi.fn(),
          playbackRate: { value: 1 },
        };
        nodes.push(node);
        return node;
      }
      createGain() {
        return { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
      }
    },
  );
  return { nodes, resume, decode, constructor };
}

describe('shared app audio', () => {
  it('shares one context and two decoded files across rapid mixed clicks', async () => {
    const audio = installAudio();
    const { playAppSound } = await import('./appSound');
    for (let index = 0; index < 90; index++)
      playAppSound((['click', 'success', 'delete'] as const)[index % 3]);
    await vi.waitFor(() => expect(audio.nodes).toHaveLength(90));
    expect(audio.constructor).toHaveBeenCalledTimes(1);
    expect(audio.decode).toHaveBeenCalledTimes(2);
    expect(
      audio.nodes.reduce(
        (count, node) => count + node.stop.mock.calls.length,
        0,
      ),
    ).toBe(82);
    expect(
      audio.nodes.every((node) => node.start.mock.calls.length === 1),
    ).toBe(true);
  });

  it('resumes a suspended context on the next user gesture', async () => {
    const audio = installAudio('suspended');
    const { playAppSound } = await import('./appSound');
    expect(() => playAppSound('click')).not.toThrow();
    expect(audio.resume).toHaveBeenCalledTimes(1);
  });

  it('retries a failed download rather than retaining a rejected cache entry', async () => {
    const audio = installAudio();
    vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    const { playAppSound } = await import('./appSound');
    playAppSound('click');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    playAppSound('click');
    await vi.waitFor(() => expect(audio.nodes).toHaveLength(1));
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
