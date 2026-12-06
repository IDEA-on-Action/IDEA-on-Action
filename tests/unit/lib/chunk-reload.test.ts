/**
 * 화면 파일 로드 실패 시 자동 새로고침 테스트
 */

import { describe, it, expect, vi } from 'vitest';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  chunkKeyFromError,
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

  it('다른 파일의 실패에는 따로 한 번 새로고침한다', () => {
    const storage = createStorage();
    const reload = vi.fn();

    reloadOnceForChunkError({ key: 'Dashboard-a.js', storage, reload, now: () => 1_000 });
    const other = reloadOnceForChunkError({ key: 'Services-b.js', storage, reload, now: () => 2_000 });
    const sameAgain = reloadOnceForChunkError({ key: 'Services-b.js', storage, reload, now: () => 3_000 });
    const firstAgain = reloadOnceForChunkError({ key: 'Dashboard-a.js', storage, reload, now: () => 4_000 });

    expect(other).toBe(true);
    expect(sameAgain).toBe(false);
    expect(firstAgain).toBe(false);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('저장된 값이 깨져 있어도 동작한다', () => {
    const storage = createStorage();
    storage.setItem('chunk-reload-at', 'not json');
    const reload = vi.fn();

    expect(reloadOnceForChunkError({ key: 'A.js', storage, reload, now: () => 1_000 })).toBe(true);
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

describe('chunkKeyFromError', () => {
  it('오류 문구에서 실패한 파일 이름을 꺼낸다', () => {
    const error = new Error(
      'Failed to fetch dynamically imported module: https://example.com/assets/About-BKGHWOVA.js'
    );

    expect(chunkKeyFromError(error)).toBe('About-BKGHWOVA.js');
    expect(chunkKeyFromError(new Error('Unable to preload CSS for /assets/index-abc.css'))).toBe('index-abc.css');
  });

  it('파일 이름이 없으면 undefined 를 돌려준다', () => {
    expect(chunkKeyFromError(new Error('boom'))).toBeUndefined();
    expect(chunkKeyFromError(undefined)).toBeUndefined();
  });
});
