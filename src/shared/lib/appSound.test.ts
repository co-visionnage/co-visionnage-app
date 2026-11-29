import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('app sound pool', () => {
  it('keeps playing rapid mixed clicks with a bounded number of shared voices', async () => {
    const instances: {
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
      currentTime: number;
    }[] = [];
    vi.stubGlobal(
      'Audio',
      class {
        currentTime = 9;
        play = vi.fn().mockResolvedValue(undefined);
        pause = vi.fn();
        constructor() {
          instances.push(this);
        }
      },
    );
    const { playAppSound } = await import('./appSound');
    for (let index = 0; index < 90; index++) {
      playAppSound((['click', 'success', 'delete'] as const)[index % 3]);
    }
    expect(instances).toHaveLength(9);
    expect(
      instances.reduce(
        (total, voice) => total + voice.play.mock.calls.length,
        0,
      ),
    ).toBe(90);
    expect(instances.every((voice) => voice.currentTime === 0)).toBe(true);
  });

  it('recovers after rejected playback and never breaks the calling action', async () => {
    const play = vi
      .fn()
      .mockRejectedValueOnce(new Error('blocked'))
      .mockResolvedValue(undefined);
    vi.stubGlobal(
      'Audio',
      class {
        pause() {}
        play = play;
      },
    );
    const { playAppSound } = await import('./appSound');
    expect(() => playAppSound('click')).not.toThrow();
    await Promise.resolve();
    playAppSound('click');
    expect(play).toHaveBeenCalledTimes(2);
  });
});
