/**
 * Claude 모델 정보 (동적 로딩용)
 *
 * @description Vite 동적/정적 import 혼재 경고 해결을 위해 분리
 */

export const CLAUDE_MODEL_INFO = {
  'claude-sonnet-5-5': {
    id: 'claude-sonnet-5-5',
    name: 'Claude Sonnet 5.5',
    description: '성능과 속도의 균형 (기본)',
    contextWindow: 1000000,
    maxOutput: 128000,
  },
  'claude-opus-5-5': {
    id: 'claude-opus-5-5',
    name: 'Claude Opus 5.5',
    description: '가장 강력한 모델',
    contextWindow: 1000000,
    maxOutput: 128000,
  },
  'claude-haiku-5-5': {
    id: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    description: '빠른 응답',
    contextWindow: 1000000,
    maxOutput: 128000,
  },
} as const;
