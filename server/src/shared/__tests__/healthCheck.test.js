import { afterEach, describe, expect, it, vi } from 'vitest';

const { prisma } = require('../../data');
const { healthCheck, DATABASE_TIMEOUT_MS } = require('../healthCheck');

function response() {
  const res = { statusCode: 200 };
  res.status = vi.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn(() => res);
  return res;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('healthCheck', () => {
  it('answers ok when the database answers', async () => {
    vi.spyOn(prisma, '$queryRaw').mockResolvedValue([{ '?column?': 1 }]);
    const res = response();

    await healthCheck({}, res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'ok' }));
  });

  it('answers 503 when the database is unreachable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('ECONNREFUSED'));
    const res = response();

    await healthCheck({}, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'unavailable' }));
  });

  it('answers 503 when the database does not answer in time', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(prisma, '$queryRaw').mockReturnValue(new Promise(() => {}));
    const res = response();

    const pending = healthCheck({}, res);
    await vi.advanceTimersByTimeAsync(DATABASE_TIMEOUT_MS + 1);
    await pending;

    expect(res.status).toHaveBeenCalledWith(503);
  });
});
