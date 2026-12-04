/**
 * 문장 안의 강조 구간을 그리는 컴포넌트
 *
 * 번역하면 어순이 바뀌므로 강조할 구간을 문장 안에 `<1>...</1>` 로 표시한다.
 * 예: <Highlight text={tx("최신 <1>소식</1>")} className="text-primary" />
 */

interface HighlightProps {
  text: string;
  /** 강조 구간에 줄 className */
  className?: string;
}

export function Highlight({
  text,
  className = "bg-gradient-primary bg-clip-text text-transparent",
}: HighlightProps) {
  const match = /^([\s\S]*?)<1>([\s\S]*?)<\/1>([\s\S]*)$/.exec(text);
  if (!match) return <>{text}</>;
  const [, before, marked, after] = match;
  return (
    <>
      {before}
      <span className={className}>{marked}</span>
      {after}
    </>
  );
}

export default Highlight;
