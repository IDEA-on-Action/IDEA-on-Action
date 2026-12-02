import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { AIChatWindow } from '@/components/ai-chat/AIChatWindow';

function renderWindow(props: Partial<Parameters<typeof AIChatWindow>[0]> = {}) {
  const handlers = {
    onClose: vi.fn(),
    onNewChat: vi.fn(),
    onSendMessage: vi.fn(),
    onLogin: vi.fn(),
  };
  render(<AIChatWindow messages={[]} isLoading={false} {...handlers} {...props} />);
  return handlers;
}

describe('AIChatWindow 로그인 안내', () => {
  it('로그인하지 않았으면 입력창 대신 로그인 안내를 보여준다', () => {
    renderWindow({ requiresLogin: true });
    expect(screen.getByText('AI 채팅은 로그인한 뒤 사용할 수 있어요.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: '메시지 입력' })).not.toBeInTheDocument();
  });

  it('로그인 버튼을 누르면 onLogin 을 부른다', async () => {
    const user = userEvent.setup();
    const { onLogin } = renderWindow({ requiresLogin: true });
    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it('로그인했으면 입력창을 보여주고 안내는 없다', () => {
    renderWindow({ requiresLogin: false });
    expect(screen.getByRole('textbox', { name: '메시지 입력' })).toBeInTheDocument();
    expect(screen.queryByText('AI 채팅은 로그인한 뒤 사용할 수 있어요.')).not.toBeInTheDocument();
  });
});
