import { afterEach, describe, expect, it, vi } from 'vitest';

const { runExclusive } = require('../runExclusive');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('runExclusive', () => {
  it('runs the task and returns its result', async () => {
    await expect(runExclusive('sync-a', async () => 42)).resolves.toEqual({
      skipped: false,
      result: 42,
    });
  });

  it('skips a run while the previous one of the same name is still going', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let finish;
    const first = runExclusive('sync-b', () => new Promise((resolve) => (finish = resolve)));
    const task = vi.fn();

    await expect(runExclusive('sync-b', task)).resolves.toEqual({ skipped: true });
    expect(task).not.toHaveBeenCalled();

    finish('done');
    await first;
  });

  it('lets another task run meanwhile', async () => {
    let finish;
    const first = runExclusive('sync-c', () => new Promise((resolve) => (finish = resolve)));

    await expect(runExclusive('sync-d', async () => 'ok')).resolves.toEqual({
      skipped: false,
      result: 'ok',
    });

    finish();
    await first;
  });

  it('releases the lock when the task fails', async () => {
    await expect(
      runExclusive('sync-e', async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    await expect(runExclusive('sync-e', async () => 1)).resolves.toEqual({
      skipped: false,
      result: 1,
    });
  });
});
