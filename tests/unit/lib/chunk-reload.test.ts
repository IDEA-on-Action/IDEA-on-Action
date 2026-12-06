/**
 * 화면 파일 로드 실패 시 자동 새로고침 테스트
 */

import { describe, it, expect, vi } from 'vitest';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  reloadOnceForChunkError,
  registerChunkReload,
} from '@/lib/chunk-reload';

function createStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

describe('reloadOnceForChunkError', () => {
  it('처음 실패하면 새로고침한다', () => {
    const reload = vi.fn();

    expect(reloadOnceForChunkError({ storage: createStorage(), reload, now: () => 1_000 })).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('방금 새로고침했는데 또 실패하면 반복하지 않는다', () => {
    const storage = createStorage();
    const reload = vi.fn();

    reloadOnceForChunkError({ storage, reload, now: () => 1_000 });
    const second = reloadOnceForChunkError({ storage, reload, now: () => 1_000 + 5_000 });

    expect(second).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('충분한 시간이 지난 뒤의 실패에는 다시 새로고침한다', () => {
    const storage = createStorage();
    const reload = vi.fn();

    reloadOnceForChunkError({ storage, reload, now: () => 1_000 });
    const later = reloadOnceForChunkError({
      storage,
      reload,
      now: () => 1_000 + CHUNK_RELOAD_COOLDOWN_MS + 1,
    });

    expect(later).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('저장소를 쓸 수 없으면 새로고침하지 않는다', () => {
    const reload = vi.fn();
    const storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => undefined,
    };

    expect(reloadOnceForChunkError({ storage, reload })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('registerChunkReload', () => {
  it('vite:preloadError 이벤트에 연결한다', () => {
    const addEventListener = vi.fn();

    registerChunkReload({ addEventListener });

    expect(addEventListener).toHaveBeenCalledWith('vite:preloadError', expect.any(Function));
  });
});
