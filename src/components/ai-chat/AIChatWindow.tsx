import { AIChatHeader } from './AIChatHeader';
import { AIChatMessages } from './AIChatMessages';
import { AIChatInput } from './AIChatInput';
import { AIChatToolStatus } from './AIChatToolStatus';
import { Button } from '@/components/ui/button';
import type { AIChatMessage } from '@/types/ai/ai-chat-widget.types';
import type { A2UIUserAction } from '@/lib/a2ui/types';
import { cn } from '@/lib/utils';

interface AIChatWindowProps {
  messages: AIChatMessage[];
  isLoading: boolean;
  onClose: () => void;
  onNewChat: () => void;
  onSendMessage: (message: string) => void;
  position?: 'bottom-right' | 'bottom-left';
  /** 현재 실행 중인 도구 이름 (Tool Use 상태 표시) */
  executingTool?: string | null;
  /** A2UI 액션 핸들러 */
  onA2UIAction?: (action: A2UIUserAction) => void;
  /** 로그인하지 않아 AI 를 쓸 수 없으면 입력창 대신 로그인 안내를 보여준다 */
  requiresLogin?: boolean;
  /** 로그인 안내의 버튼을 눌렀을 때 */
  onLogin?: () => void;
}

/**
 * AI 채팅창 컴포넌트
 *
 * @description
 * 채팅창의 레이아웃을 구성합니다. Header, Messages, Input을 포함합니다.
 */
export function AIChatWindow({
  messages,
  isLoading,
  onClose,
  onNewChat,
  onSendMessage,
  position = 'bottom-right',
  executingTool,
  onA2UIAction,
  requiresLogin = false,
  onLogin,
}: AIChatWindowProps) {
  return (
    <div
      className={cn(
        // 열린 채팅창은 앱 설치 안내(z-50)보다 위에 둔다. 같은 z-50 이면 나중에 그려지는 안내가 입력·버튼을 가린다
        'fixed z-[60] flex flex-col',
        // 좁은 화면에서도 화면 밖으로 넘치지 않게 한다(right-6/left-6 여백 24px 씩, 위쪽은 bottom-24 와 여백)
        'h-[600px] max-h-[calc(100vh-7rem)] w-[400px] max-w-[calc(100vw-3rem)]',
        'bg-background border rounded-lg shadow-2xl',
        'animate-in slide-in-from-bottom-4 duration-300',
        position === 'bottom-right' ? 'bottom-24 right-6' : 'bottom-24 left-6'
      )}
    >
      {/* 헤더 */}
      <AIChatHeader onClose={onClose} onNewChat={onNewChat} />

      {/* 메시지 목록 */}
      <AIChatMessages messages={messages} isLoading={isLoading} onA2UIAction={onA2UIAction} />

      {/* 도구 실행 상태 */}
      <AIChatToolStatus toolName={executingTool ?? null} />

      {/* 입력창. 로그인하지 않았으면 API 가 요청을 거절하므로 입력 대신 로그인을 안내한다 */}
      {requiresLogin ? (
        <div className="border-t p-4 text-center" role="status">
          <p className="text-sm text-muted-foreground">AI 채팅은 로그인한 뒤 사용할 수 있어요.</p>
          <Button className="mt-3 w-full" onClick={onLogin}>
            로그인
          </Button>
        </div>
      ) : (
        <AIChatInput onSend={onSendMessage} disabled={isLoading || !!executingTool} />
      )}
    </div>
  );
}
