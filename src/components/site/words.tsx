/** Sets a heading word by word, so each word can rise into place. It is ordinary text to screen readers and when scripts are off. */
export function Words({ children, className = "" }: { children: string; className?: string }) {
  return <span className={`words ${className}`}>{children.split(" ").map((w, i) => <span key={i}>{i > 0 && " "}<span className="word"><span style={{ "--i": i } as React.CSSProperties}>{w}</span></span></span>)}</span>;
}
